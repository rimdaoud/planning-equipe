import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { test, describe, before, after } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(__dirname, '..');
const INDEX_URL = pathToFileURL(path.join(PROJECT_DIR, 'index.html')).href;

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean);

function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome/Chromium introuvable. Définissez CHROME_PATH.');
}

class CDPClient {
  constructor(chromePath) {
    this.chromePath = chromePath;
    this.proc = null;
    this.userDataDir = null;
    this.nextId = 1;
    this.pending = new Map();
    this.eventListeners = new Map();
    this.buffer = '';
    this.sessionId = null;
    this.consoleErrors = [];
    this.pageErrors = [];
  }

  async launch() {
    this.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'planning-e2e-'));
    this.proc = spawn(
      this.chromePath,
      [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--no-first-run',
        '--no-default-browser-check',
        '--window-size=1440,900',
        '--remote-debugging-pipe',
        `--user-data-dir=${this.userDataDir}`,
        'about:blank'
      ],
      { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] }
    );

    const readStream = this.proc.stdio[4];
    readStream.on('data', (chunk) => {
      this.buffer += chunk.toString('utf8');
      let sep;
      while ((sep = this.buffer.indexOf('\0')) !== -1) {
        const raw = this.buffer.slice(0, sep);
        this.buffer = this.buffer.slice(sep + 1);
        if (!raw) continue;
        this._handleMessage(JSON.parse(raw));
      }
    });

    this.proc.stdio[4].on('error', () => {});
    this.proc.stdio[3].on('error', () => {});

    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', {
      targetId,
      flatten: true
    });
    this.sessionId = sessionId;

    await this.send('Page.enable', {}, true);
    await this.send('Runtime.enable', {}, true);
    await this.send('DOM.enable', {}, true);
    await this.send('Log.enable', {}, true);

    this.on('Runtime.exceptionThrown', (params) => {
      const desc =
        params.exceptionDetails?.exception?.description ||
        params.exceptionDetails?.text ||
        'Unknown exception';
      this.pageErrors.push(desc);
    });
    this.on('Runtime.consoleAPICalled', (params) => {
      if (params.type === 'error') {
        const msg = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
        this.consoleErrors.push(msg);
      }
    });
    this.on('Log.entryAdded', (params) => {
      if (params.entry?.level === 'error') {
        this.consoleErrors.push(`${params.entry.source}: ${params.entry.text}`);
      }
    });
  }

  _handleMessage(msg) {
    if (msg.id && this.pending.has(msg.id)) {
      const { resolve, reject } = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      if (msg.error) {
        reject(new Error(`CDP error ${msg.error.code}: ${msg.error.message}`));
      } else {
        resolve(msg.result);
      }
      return;
    }
    if (msg.method) {
      const listeners = this.eventListeners.get(msg.method) || [];
      for (const fn of listeners) fn(msg.params);
    }
  }

  on(method, fn) {
    if (!this.eventListeners.has(method)) this.eventListeners.set(method, []);
    this.eventListeners.get(method).push(fn);
  }

  send(method, params = {}, useSession = false) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      const payload = { id, method, params };
      if (useSession && this.sessionId) payload.sessionId = this.sessionId;
      this.proc.stdio[3].write(JSON.stringify(payload) + '\0');
    });
  }

  clearErrors() {
    this.consoleErrors = [];
    this.pageErrors = [];
  }

  async goto(url) {
    const loadPromise = new Promise((resolve) => {
      const handler = () => {
        const list = this.eventListeners.get('Page.loadEventFired') || [];
        const idx = list.indexOf(handler);
        if (idx !== -1) list.splice(idx, 1);
        resolve();
      };
      this.on('Page.loadEventFired', handler);
    });
    await this.send('Page.navigate', { url }, true);
    await loadPromise;
    await this.sleep(80);
  }

  async eval(expression) {
    const res = await this.send(
      'Runtime.evaluate',
      {
        expression,
        awaitPromise: true,
        returnByValue: true
      },
      true
    );
    if (res.exceptionDetails) {
      const desc =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        'Eval error';
      throw new Error(desc);
    }
    return res.result?.value;
  }

  async resetAndLoad(storageValue = null) {
    this.clearErrors();
    await this.goto(INDEX_URL);
    await this.eval(`(() => {
      localStorage.clear();
      ${storageValue === null ? '' : `localStorage.setItem('planning_equipe_standalone_v1', ${JSON.stringify(storageValue)});`}
      return true;
    })()`);
    await this.goto(INDEX_URL);
    await this.installMocks();
  }

  async reload() {
    await this.goto(INDEX_URL);
    await this.installMocks();
  }

  async installMocks() {
    await this.eval(`(() => {
      window.__confirmQueue = [];
      window.__confirmDefault = true;
      window.__confirmCalls = [];
      window.confirm = (msg) => {
        window.__confirmCalls.push(msg);
        return window.__confirmQueue.length ? window.__confirmQueue.shift() : window.__confirmDefault;
      };
      window.__printCalls = 0;
      window.print = () => { window.__printCalls++; };

      window.__downloads = [];
      const origCreateObjectURL = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (blob) => {
        const id = 'blob:mock-' + window.__downloads.length;
        const entry = { id, type: blob.type, text: null, bytes: null };
        window.__downloads.push(entry);
        blob.arrayBuffer().then((buf) => {
          const u8 = new Uint8Array(buf);
          entry.bytes = Array.from(u8.slice(0, 4));
          entry.text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(u8);
        });
        return id;
      };
      URL.revokeObjectURL = () => {};
      const origClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (this.download) {
          const last = window.__downloads[window.__downloads.length - 1];
          if (last) last.filename = this.download;
          return;
        }
        return origClick.call(this);
      };
      return true;
    })()`);
  }

  async sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async close() {
    if (this.proc) {
      const exitPromise = new Promise((resolve) => this.proc.once('exit', resolve));
      this.proc.kill('SIGTERM');
      await Promise.race([exitPromise, this.sleep(2000)]);
    }
    if (this.userDataDir) {
      for (let i = 0; i < 5; i++) {
        try {
          fs.rmSync(this.userDataDir, { recursive: true, force: true });
          break;
        } catch {
          await this.sleep(100);
        }
      }
    }
  }
}

let cdp;

before(async () => {
  cdp = new CDPClient(findChrome());
  await cdp.launch();
});

after(async () => {
  if (cdp) await cdp.close();
});

function assertNoErrors() {
  assert.deepEqual(cdp.pageErrors, [], `Exceptions JS détectées: ${cdp.pageErrors.join(' | ')}`);
  assert.deepEqual(cdp.consoleErrors, [], `Erreurs console détectées: ${cdp.consoleErrors.join(' | ')}`);
}

describe('Planning Équipe — Tests E2E automatisés', () => {
  test('1. Chargement initial, CSS et données de démonstration', async () => {
    await cdp.resetAndLoad();

    const info = await cdp.eval(`({
      title: document.title,
      establishment: document.getElementById('establishment-name-display').textContent,
      teamBadge: document.getElementById('team-count-badge').textContent,
      rowCount: document.querySelectorAll('#week-table-body tr').length,
      colCount: document.querySelectorAll('#week-table-head th').length,
      demoBannerVisible: !document.getElementById('demo-banner').hidden,
      paintChips: document.querySelectorAll('#paint-chips .paint-chip').length,
      totalHours: document.getElementById('kpi-total-hours').textContent,
      contractHours: document.getElementById('kpi-contract-hours').textContent,
      activeEmployees: document.getElementById('kpi-active-employees').textContent,
      hasStorage: !!localStorage.getItem('planning_equipe_standalone_v1'),
      cssLoaded: getComputedStyle(document.querySelector('.topbar')).display === 'flex',
      undoDisabled: document.getElementById('btn-undo').disabled,
      redoDisabled: document.getElementById('btn-redo').disabled
    })`);

    assert.equal(info.title, 'Entreprise 1 — Planning Équipe');
    assert.equal(info.establishment, 'Entreprise 1');
    assert.equal(info.teamBadge, '10');
    assert.equal(info.rowCount, 10);
    assert.equal(info.colCount, 9); // Employé + 7 jours + Total
    assert.equal(info.demoBannerVisible, true);
    assert.equal(info.paintChips, 11); // 10 modèles + Gomme
    assert.match(info.totalHours, /^\d+h(\d{2})?$/);
    assert.equal(info.contractHours, '/ 350h contrat');
    assert.equal(info.activeEmployees, '10/10');
    assert.equal(info.hasStorage, true);
    assert.equal(info.cssLoaded, true);
    assert.equal(info.undoDisabled, true);
    assert.equal(info.redoDisabled, true);
    assertNoErrors();
  });

  test('2. Bandeau démo : masquer et partir d\'une feuille blanche', async () => {
    await cdp.resetAndLoad();

    await cdp.eval(`document.getElementById('btn-dismiss-demo').click()`);
    assert.equal(await cdp.eval(`document.getElementById('demo-banner').hidden`), true);

    await cdp.reload();
    assert.equal(
      await cdp.eval(`document.getElementById('demo-banner').hidden`),
      true,
      'Le bandeau démo ne doit pas réapparaître après rechargement'
    );

    // Recommencer pour tester "Partir d'une feuille blanche"
    await cdp.resetAndLoad();
    await cdp.eval(`document.getElementById('btn-clear-demo').click()`);
    const afterClear = await cdp.eval(`({
      bannerHidden: document.getElementById('demo-banner').hidden,
      shifts: document.querySelectorAll('.shift-pill').length,
      totalHours: document.getElementById('kpi-total-hours').textContent
    })`);
    assert.equal(afterClear.bannerHidden, true);
    assert.equal(afterClear.shifts, 0);
    assert.equal(afterClear.totalHours, '0h');
    assertNoErrors();
  });

  test('3. Navigation semaine, filtre employés et copier S-1', async () => {
    await cdp.resetAndLoad();

    const initial = await cdp.eval(`({
      badge: document.getElementById('week-number-badge').textContent,
      range: document.getElementById('week-range-label').textContent,
      shifts: document.querySelectorAll('.shift-pill').length
    })`);

    // Semaine suivante (doit être vide)
    await cdp.eval(`document.getElementById('week-next').click()`);
    const next = await cdp.eval(`({
      badge: document.getElementById('week-number-badge').textContent,
      shifts: document.querySelectorAll('.shift-pill').length
    })`);
    assert.notEqual(next.badge, initial.badge);
    assert.equal(next.shifts, 0);

    // Copier S-1
    await cdp.eval(`document.getElementById('btn-copy-prev-week').click()`);
    assert.equal(
      await cdp.eval(`document.querySelectorAll('.shift-pill').length`),
      initial.shifts,
      'Copier S-1 doit copier tous les créneaux de la semaine précédente'
    );

    // Aller 2 semaines plus loin (S-1 vide -> erreur toast, undo non modifié)
    await cdp.eval(`document.getElementById('week-next').click(); document.getElementById('week-next').click();`);
    const undoCountBefore = await cdp.eval(`document.getElementById('btn-undo').disabled`);
    await cdp.eval(`document.getElementById('btn-copy-prev-week').click()`);
    const toastErr = await cdp.eval(`document.querySelector('.toast.error')?.textContent || ''`);
    assert.match(toastErr, /Aucun créneau/);
    assert.equal(await cdp.eval(`document.getElementById('btn-undo').disabled`), undoCountBefore);

    // Retour aujourd'hui + sélecteur de date
    await cdp.eval(`document.getElementById('week-today').click()`);
    assert.equal(await cdp.eval(`document.getElementById('week-number-badge').textContent`), initial.badge);

    await cdp.eval(`
      const p = document.getElementById('week-date-picker');
      p.value = '2026-01-07';
      p.dispatchEvent(new Event('change'));
    `);
    assert.equal(await cdp.eval(`document.getElementById('week-number-badge').textContent`), 'S02');

    // Filtre par nom, rôle et sans résultat
    await cdp.eval(`document.getElementById('week-today').click()`);
    await cdp.eval(`(() => {
      const f = document.getElementById('employee-filter');
      f.value = 'caro';
      f.dispatchEvent(new Event('input'));
    })()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr').length`), 1);

    await cdp.eval(`(() => {
      const f = document.getElementById('employee-filter');
      f.value = 'responsable';
      f.dispatchEvent(new Event('input'));
    })()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr').length`), 1);

    await cdp.eval(`(() => {
      const f = document.getElementById('employee-filter');
      f.value = 'zzzzinexistant';
      f.dispatchEvent(new Event('input'));
    })()`);
    assert.match(await cdp.eval(`document.getElementById('week-table-body').textContent`), /Aucun employé/);

    await cdp.eval(`(() => {
      const f = document.getElementById('employee-filter');
      f.value = '';
      f.dispatchEvent(new Event('input'));
    })()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr').length`), 10);
    assertNoErrors();
  });

  test('4. Pinceau rapide, Gomme et touche Échap', async () => {
    await cdp.resetAndLoad();
    await cdp.eval(`document.getElementById('btn-clear-demo').click()`);

    // Activer Matin (07:00-14:30 pause 30m => 7h)
    await cdp.eval(`document.querySelector('[data-paint="tpl-matin"]').click()`);
    assert.equal(await cdp.eval(`document.body.classList.contains('paint-mode-active')`), true);

    await cdp.eval(`
      const cells = document.querySelectorAll('#week-table-body tr:first-child .slot-cell');
      cells[0].click();
      cells[1].click();
    `);
    assert.equal(await cdp.eval(`document.getElementById('shift-modal').hidden`), true);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 2);
    assert.equal(await cdp.eval(`document.getElementById('kpi-total-hours').textContent`), '14h');

    // Activer Gomme
    await cdp.eval(`document.querySelector('[data-paint="__ERASE__"]').click()`);
    await cdp.eval(`document.querySelector('#week-table-body tr:first-child .slot-cell').click()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 1);
    assert.equal(await cdp.eval(`document.getElementById('kpi-total-hours').textContent`), '7h');

    // Touche Échap quitte le mode pinceau
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    assert.equal(await cdp.eval(`document.body.classList.contains('paint-mode-active')`), false);
    assertNoErrors();
  });

  test('5. Glisser-déposer (déplacement, échange et copie Alt)', async () => {
    await cdp.resetAndLoad();
    await cdp.eval(`document.getElementById('btn-clear-demo').click()`);

    // Peindre Matin sur (0,0) et Soir sur (0,1)
    await cdp.eval(`
      document.querySelector('[data-paint="tpl-matin"]').click();
      document.querySelectorAll('#week-table-body tr:first-child .slot-cell')[0].click();
      document.querySelector('[data-paint="tpl-soir"]').click();
      document.querySelectorAll('#week-table-body tr:first-child .slot-cell')[1].click();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    `);

    // Déplacer/échanger (0,0) <-> (0,1)
    await cdp.eval(`(() => {
      const cells = document.querySelectorAll('#week-table-body tr:first-child .slot-cell');
      const pill = cells[0].querySelector('.shift-pill');
      const dt = new DataTransfer();
      pill.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
      cells[1].dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      cells[1].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    })()`);

    const swapped = await cdp.eval(`
      Array.from(document.querySelectorAll('#week-table-body tr:first-child .slot-cell'))
        .slice(0, 2)
        .map(c => c.querySelector('.shift-label')?.textContent || null)
    `);
    assert.deepEqual(swapped, ['Soir', 'Matin']);

    // Copier avec Alt vers (0,2)
    await cdp.eval(`(() => {
      const cells = document.querySelectorAll('#week-table-body tr:first-child .slot-cell');
      const pill = cells[0].querySelector('.shift-pill');
      const dt = new DataTransfer();
      pill.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
      cells[2].dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      cells[2].dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, altKey: true, dataTransfer: dt }));
    })()`);
    const copied = await cdp.eval(`
      Array.from(document.querySelectorAll('#week-table-body tr:first-child .slot-cell'))
        .slice(0, 3)
        .map(c => c.querySelector('.shift-label')?.textContent || null)
    `);
    assert.deepEqual(copied, ['Soir', 'Matin', 'Soir']);
    assertNoErrors();
  });

  test('6. Modale créneau : simple, coupure, nuit, absence, lun–ven et suppression', async () => {
    await cdp.resetAndLoad();
    await cdp.eval(`document.getElementById('btn-clear-demo').click()`);

    // Ouvrir cellule vide -> bouton supprimer masqué
    await cdp.eval(`document.querySelector('#week-table-body tr:first-child .slot-cell').click()`);
    assert.equal(await cdp.eval(`document.getElementById('shift-modal').hidden`), false);
    assert.equal(await cdp.eval(`document.getElementById('btn-delete-shift').hidden`), true);

    // Créneau coupure avec aperçu en direct
    await cdp.eval(`
      document.getElementById('shift-label').value = 'Service';
      document.getElementById('shift-start-1').value = '09:00';
      document.getElementById('shift-end-1').value = '12:30';
      document.getElementById('shift-break-start').value = '';
      document.getElementById('shift-break').value = '30';
      document.getElementById('shift-split-toggle').checked = true;
      document.getElementById('shift-split-toggle').dispatchEvent(new Event('change'));
      document.getElementById('shift-start-2').value = '18:00';
      document.getElementById('shift-end-2').value = '22:00';
      document.getElementById('shift-end-2').dispatchEvent(new Event('input'));
      document.getElementById('shift-note').value = 'Caisse';
    `);
    assert.equal(await cdp.eval(`document.getElementById('shift-duration-preview').textContent.trim()`), 'Temps effectif : 7h');

    // Appliquer lun–ven
    await cdp.eval(`
      document.getElementById('shift-apply-week').checked = true;
      document.getElementById('btn-save-shift').click();
    `);
    assert.equal(await cdp.eval(`document.getElementById('shift-modal').hidden`), true);
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr:first-child .shift-pill').length`), 5);
    assert.equal(await cdp.eval(`document.getElementById('kpi-total-hours').textContent`), '35h');
    assert.match(await cdp.eval(`document.querySelector('#week-table-body tr:first-child .shift-note').textContent`), /Caisse/);

    // Créneau de nuit (passage minuit : 22:00 -> 06:00, pause 0 => 8h)
    await cdp.eval(`document.querySelectorAll('#week-table-body tr:first-child .slot-cell')[5].click()`);
    await cdp.eval(`
      document.getElementById('shift-split-toggle').checked = false;
      document.getElementById('shift-split-toggle').dispatchEvent(new Event('change'));
      document.getElementById('shift-label').value = 'Nuit';
      document.getElementById('shift-start-1').value = '22:00';
      document.getElementById('shift-end-1').value = '06:00';
      document.getElementById('shift-break').value = '0';
      document.getElementById('shift-end-1').dispatchEvent(new Event('input'));
    `);
    assert.equal(await cdp.eval(`document.getElementById('shift-duration-preview').textContent.trim()`), 'Temps effectif : 8h');
    await cdp.eval(`document.getElementById('btn-save-shift').click()`);
    assert.equal(await cdp.eval(`document.getElementById('kpi-total-hours').textContent`), '43h');

    // Absence Formation avec heures comptées (7h)
    await cdp.eval(`document.querySelectorAll('#week-table-body tr:first-child .slot-cell')[6].click()`);
    await cdp.eval(`
      document.querySelector('.seg-btn[data-entry-type="absence"]').click();
      document.getElementById('absence-type').value = 'FOR';
      document.getElementById('absence-type').dispatchEvent(new Event('change'));
      document.getElementById('absence-hours').value = '7';
      document.getElementById('btn-save-shift').click();
    `);
    assert.equal(await cdp.eval(`document.getElementById('kpi-total-hours').textContent`), '50h');

    // Supprimer le créneau de samedi
    await cdp.eval(`document.querySelectorAll('#week-table-body tr:first-child .slot-cell')[5].click()`);
    assert.equal(await cdp.eval(`document.getElementById('btn-delete-shift').hidden`), false);
    await cdp.eval(`document.getElementById('btn-delete-shift').click()`);
    assert.equal(await cdp.eval(`document.getElementById('kpi-total-hours').textContent`), '42h');
    assertNoErrors();
  });

  test('7. Moteur d\'alertes (durée jour, repos < 11h, heures sup., max hebdo, sous-effectif)', async () => {
    await cdp.resetAndLoad();
    await cdp.eval(`document.getElementById('btn-clear-demo').click()`);

    // Jour 0 : 07:00-23:00 (16h > 10h max) -> alerte Durée jour
    // Jour 1 : 06:00-18:00 (repos 7h < 11h, 12h > 10h) -> alerte Repos + Durée jour
    // Jour 2-4 : 08:00-18:00 (10h chacun) -> total 58h (> 35h contrat, > 48h max hebdo)
    await cdp.eval(`
      const cells = document.querySelectorAll('#week-table-body tr:first-child .slot-cell');
      const addShift = (idx, start, end) => {
        cells[idx].click();
        document.getElementById('shift-start-1').value = start;
        document.getElementById('shift-end-1').value = end;
        document.getElementById('shift-break').value = '0';
        document.getElementById('btn-save-shift').click();
      };
      addShift(0, '07:00', '23:00');
      addShift(1, '06:00', '18:00');
      addShift(2, '08:00', '18:00');
      addShift(3, '08:00', '18:00');
      addShift(4, '08:00', '18:00');
    `);

    await cdp.eval(`document.getElementById('kpi-alerts-btn').click()`);
    const alertInfo = await cdp.eval(`({
      panelVisible: !document.getElementById('alerts-panel').hidden,
      types: Array.from(document.querySelectorAll('#alerts-list .alert-badge')).map(e => e.textContent),
      issueCells: document.querySelectorAll('.shift-pill.has-issue').length,
      overtime: document.getElementById('kpi-overtime').textContent
    })`);

    assert.equal(alertInfo.panelVisible, true);
    assert.ok(alertInfo.types.includes('Durée jour'), 'Alerte Durée jour attendue');
    assert.ok(alertInfo.types.some((t) => t.startsWith('Repos <')), 'Alerte Repos attendue');
    assert.ok(alertInfo.types.includes('Max hebdo'), 'Alerte Max hebdo attendue');
    assert.ok(alertInfo.types.includes('Sous-effectif'), 'Alerte Sous-effectif attendue');
    assert.ok(alertInfo.issueCells >= 2);
    assert.equal(alertInfo.overtime, '23h'); // 58h - 35h

    // Fermer panneau alertes
    await cdp.eval(`document.getElementById('alerts-panel-close').click()`);
    assert.equal(await cdp.eval(`document.getElementById('alerts-panel').hidden`), true);
    assertNoErrors();
  });

  test('8. Annuler / Rétablir (boutons et raccourcis clavier)', async () => {
    await cdp.resetAndLoad();
    await cdp.eval(`document.getElementById('btn-clear-demo').click()`);

    await cdp.eval(`
      document.querySelector('[data-paint="tpl-journee"]').click();
      document.querySelectorAll('#week-table-body tr:first-child .slot-cell')[0].click();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    `);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 1);

    // Undo via bouton
    await cdp.eval(`document.getElementById('btn-undo').click()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 0);

    // Redo via bouton
    await cdp.eval(`document.getElementById('btn-redo').click()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 1);

    // Ctrl+Z ignoré quand focus dans un input
    await cdp.eval(`
      const f = document.getElementById('employee-filter');
      f.focus();
      f.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
      f.blur();
    `);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 1);

    // Ctrl+Z / Ctrl+Y hors input
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }))`);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 0);

    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'y', ctrlKey: true }))`);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 1);

    // Vérifier persistance après Ctrl+Z puis reload
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }))`);
    await cdp.reload();
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 0);
    assertNoErrors();
  });

  test('9. Vue Journée (timeline, couverture horaire, navigation et ouverture modale)', async () => {
    await cdp.resetAndLoad();

    // Aller vers la vue Journée via clic sur l'en-tête d'un jour
    await cdp.eval(`document.querySelector('.day-head-btn').click()`);
    const dayInfo = await cdp.eval(`({
      viewActive: document.getElementById('view-day').classList.contains('active'),
      rows: document.querySelectorAll('#day-timeline-container .timeline-row').length,
      bars: document.querySelectorAll('.timeline-bar').length,
      absChips: document.querySelectorAll('.timeline-abs-chip').length,
      coverageSlots: document.querySelectorAll('.coverage-slot').length,
      summary: document.getElementById('day-summary-pill').textContent
    })`);
    assert.equal(dayInfo.viewActive, true);
    assert.equal(dayInfo.rows, 12); // header + 10 employés + coverage
    assert.ok(dayInfo.bars >= 6);
    assert.ok(dayInfo.absChips >= 1);
    assert.equal(dayInfo.coverageSlots, 16); // 7h -> 23h
    assert.match(dayInfo.summary, /présent/);

    // Navigation jour suivant / précédent
    const lbl1 = await cdp.eval(`document.getElementById('day-label').textContent`);
    await cdp.eval(`document.getElementById('day-next').click()`);
    const lbl2 = await cdp.eval(`document.getElementById('day-label').textContent`);
    assert.notEqual(lbl2, lbl1);
    await cdp.eval(`document.getElementById('day-prev').click()`);
    assert.equal(await cdp.eval(`document.getElementById('day-label').textContent`), lbl1);

    // Clic sur une piste ouvre la modale
    await cdp.eval(`document.querySelector('.timeline-track').click()`);
    assert.equal(await cdp.eval(`document.getElementById('shift-modal').hidden`), false);
    await cdp.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    assertNoErrors();
  });

  test('10. Vue Mois (jours du mois, changement d\'année, édition cellule)', async () => {
    await cdp.resetAndLoad();

    await cdp.eval(`document.querySelector('.nav-tab[data-view="month"]').click()`);
    assert.equal(await cdp.eval(`document.getElementById('view-month').classList.contains('active')`), true);
    assert.equal(await cdp.eval(`document.querySelectorAll('#month-table-body tr').length`), 10);

    // Vérifier le passage Décembre 2026 -> Janvier 2027
    const initialDays = await cdp.eval(`document.querySelectorAll('#month-table-head th').length`);
    assert.equal(initialDays, 33); // Employé + 31 jours + Total (décembre)

    await cdp.eval(`document.getElementById('month-next').click()`);
    assert.match(await cdp.eval(`document.getElementById('month-label').textContent`), /janvier 2027/i);
    assert.equal(await cdp.eval(`document.querySelectorAll('#month-table-head th').length`), 33);

    // Février 2027 (28 jours)
    await cdp.eval(`document.getElementById('month-next').click()`);
    assert.match(await cdp.eval(`document.getElementById('month-label').textContent`), /février 2027/i);
    assert.equal(await cdp.eval(`document.querySelectorAll('#month-table-head th').length`), 30); // Employé + 28 + Total

    // Édition d'une cellule depuis la vue Mois
    await cdp.eval(`document.querySelector('#month-table-body tr:first-child .month-cell').click()`);
    assert.equal(await cdp.eval(`document.getElementById('shift-modal').hidden`), false);
    await cdp.eval(`
      document.getElementById('shift-start-1').value = '09:00';
      document.getElementById('shift-end-1').value = '17:00';
      document.getElementById('shift-break').value = '0';
      document.getElementById('btn-save-shift').click();
    `);
    assert.equal(await cdp.eval(`document.querySelector('#month-table-body tr:first-child .month-badge')?.textContent`), '8h');
    assert.equal(await cdp.eval(`document.querySelector('#month-table-body tr:first-child .col-tot')?.textContent`), '8h');
    assertNoErrors();
  });

  test('11. Vue Équipe (ajout, validation, modification, suppression et undo)', async () => {
    await cdp.resetAndLoad();

    await cdp.eval(`document.querySelector('.nav-tab[data-view="team"]').click()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('.employee-card').length`), 10);

    // Validation nom vide
    await cdp.eval(`
      document.getElementById('btn-add-employee').click();
      document.getElementById('emp-name').value = '   ';
      document.getElementById('btn-save-employee').click();
    `);
    assert.equal(await cdp.eval(`document.getElementById('employee-modal').hidden`), false);
    assert.match(await cdp.eval(`document.querySelector('.toast.error')?.textContent || ''`), /requis/);

    // Ajout d'un employé
    await cdp.eval(`
      document.getElementById('emp-name').value = 'Nadia';
      document.getElementById('emp-role').value = 'Manager';
      document.getElementById('emp-contract').value = '39';
      document.getElementById('emp-phone').value = '06 12 34 56 78';
      document.getElementById('emp-email').value = 'nadia@test.fr';
      document.getElementById('btn-save-employee').click();
    `);
    assert.equal(await cdp.eval(`document.querySelectorAll('.employee-card').length`), 11);
    assert.equal(await cdp.eval(`document.getElementById('team-count-badge').textContent`), '11');

    // Modification de Nadia
    await cdp.eval(`
      const editBtns = document.querySelectorAll('[data-edit-emp]');
      editBtns[editBtns.length - 1].click();
      document.getElementById('emp-contract').value = '24';
      document.getElementById('btn-save-employee').click();
    `);
    assert.match(await cdp.eval(`document.querySelector('#team-grid .employee-card:last-child').textContent`), /24h/);

    // Vérifier persistance après rechargement
    await cdp.reload();
    await cdp.eval(`document.querySelector('.nav-tab[data-view="team"]').click()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('.employee-card').length`), 11);

    // Suppression de Nadia
    await cdp.eval(`
      const editBtns = document.querySelectorAll('[data-edit-emp]');
      editBtns[editBtns.length - 1].click();
      document.getElementById('btn-delete-employee').click();
    `);
    assert.equal(await cdp.eval(`document.querySelectorAll('.employee-card').length`), 10);
    assertNoErrors();
  });

  test('12. BUG CHECK — Annuler après suppression d\'employé restaure-t-il l\'employé ?', async () => {
    await cdp.resetAndLoad();

    await cdp.eval(`document.querySelector('.nav-tab[data-view="team"]').click()`);
    await cdp.eval(`
      document.querySelector('[data-edit-emp="emp-caroline"]').click();
      document.getElementById('btn-delete-employee').click();
    `);
    assert.equal(await cdp.eval(`document.querySelectorAll('.employee-card').length`), 9);

    // Undo devrait théoriquement restaurer l'employé supprimé (pushHistory a été appelé avant la suppression)
    await cdp.eval(`document.getElementById('btn-undo').click()`);
    const countAfterUndo = await cdp.eval(`document.querySelectorAll('.employee-card').length`);
    assert.equal(
      countAfterUndo,
      10,
      `Après Annuler, Caroline n'est pas restaurée (${countAfterUndo} employés au lieu de 10) : pushHistory() ne sauvegarde que state.entries et pas state.employees.`
    );
  });

  test('13. Modèles & Réglages (paramètres, CRUD modèles, réinitialisation)', async () => {
    await cdp.resetAndLoad();

    await cdp.eval(`document.querySelector('.nav-tab[data-view="settings"]').click()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('.template-row').length`), 10);

    // Modifier les réglages
    await cdp.eval(`
      document.getElementById('setting-name').value = 'Bistro Test';
      document.getElementById('setting-min-staff').value = '6';
      document.getElementById('setting-min-rest').value = '12';
      document.getElementById('settings-form').dispatchEvent(new Event('submit', { cancelable: true }));
    `);
    assert.equal(await cdp.eval(`document.getElementById('establishment-name-display').textContent`), 'Bistro Test');

    // Créer un modèle de créneau
    await cdp.eval(`
      document.getElementById('btn-add-template').click();
      document.getElementById('tpl-label').value = 'Tard';
      document.getElementById('tpl-start-1').value = '18:00';
      document.getElementById('tpl-end-1').value = '23:30';
      document.getElementById('btn-save-template').click();
    `);
    assert.equal(await cdp.eval(`document.querySelectorAll('.template-row').length`), 11);

    // Vérifier qu'il apparaît dans la barre de pinceau rapide
    await cdp.eval(`document.querySelector('.nav-tab[data-view="week"]').click()`);
    assert.equal(await cdp.eval(`document.querySelectorAll('#paint-chips .paint-chip').length`), 12);

    // Supprimer le modèle créé
    await cdp.eval(`
      document.querySelector('.nav-tab[data-view="settings"]').click();
      const btns = document.querySelectorAll('[data-edit-tpl]');
      btns[btns.length - 1].click();
      document.getElementById('btn-delete-template').click();
    `);
    assert.equal(await cdp.eval(`document.querySelectorAll('.template-row').length`), 10);

    // Réinitialisation complète
    await cdp.eval(`document.getElementById('btn-factory-reset').click()`);
    assert.equal(await cdp.eval(`document.getElementById('establishment-name-display').textContent`), 'Entreprise 1');
    assert.match(await cdp.eval(`document.getElementById('storage-info').textContent`), /Jours planifiés enregistrés :\s*0/);
    assertNoErrors();
  });

  test('14. Exports JSON / CSV / Impression et Import JSON (valide & invalide)', async () => {
    await cdp.resetAndLoad();

    // Export JSON
    await cdp.eval(`document.getElementById('action-export-json').click()`);
    await cdp.sleep(50);
    const jsonExport = await cdp.eval(`window.__downloads[window.__downloads.length - 1]`);
    assert.match(jsonExport.filename, /^sauvegarde-planning-\d{4}-\d{2}-\d{2}\.json$/);
    const parsed = JSON.parse(jsonExport.text);
    assert.equal(parsed.version, 2);
    assert.equal(parsed.companies['company-1'].employees.length, 10);
    assert.equal(parsed.companies['company-2'].employees.length, 7);
    assert.ok(Object.keys(parsed.companies['company-1'].entries).length > 0);

    // Export CSV semaine
    await cdp.eval(`document.getElementById('action-export-csv').click()`);
    await cdp.sleep(50);
    const csvWeek = await cdp.eval(`window.__downloads[window.__downloads.length - 1]`);
    assert.match(csvWeek.filename, /^planning-entreprise-1-semaine-.*\.csv$/);
    assert.deepEqual(csvWeek.bytes.slice(0, 3), [0xef, 0xbb, 0xbf], 'BOM UTF-8 manquant');
    assert.equal(csvWeek.text.split('\r\n').length, 11); // header + 10 employés
    assert.ok(csvWeek.text.includes(';'), 'Séparateur ; attendu');

    // Export CSV mois
    await cdp.eval(`
      document.querySelector('.nav-tab[data-view="month"]').click();
      document.getElementById('btn-export-month-csv').click();
    `);
    await cdp.sleep(50);
    const csvMonth = await cdp.eval(`window.__downloads[window.__downloads.length - 1]`);
    assert.match(csvMonth.filename, /^planning-entreprise-1-mois-\d{4}-\d{2}\.csv$/);
    assert.deepEqual(csvMonth.bytes.slice(0, 3), [0xef, 0xbb, 0xbf], 'BOM UTF-8 manquant (mois)');
    assert.equal(csvMonth.text.split('\r\n').length, 11);

    // Impression depuis une autre vue bascule sur Semaine
    await cdp.eval(`document.getElementById('action-print').click()`);
    await cdp.sleep(150);
    assert.equal(await cdp.eval(`document.getElementById('view-week').classList.contains('active')`), true);
    assert.equal(await cdp.eval(`window.__printCalls`), 1);

    // Vérifier media print CSS
    await cdp.send('Emulation.setEmulatedMedia', { media: 'print' }, true);
    const printStyles = await cdp.eval(`({
      topbarDisplay: getComputedStyle(document.querySelector('.topbar')).display,
      printHeaderDisplay: getComputedStyle(document.querySelector('.print-header')).display
    })`);
    assert.equal(printStyles.topbarDisplay, 'none');
    assert.notEqual(printStyles.printHeaderDisplay, 'none');
    await cdp.send('Emulation.setEmulatedMedia', { media: '' }, true);

    // Import JSON invalide -> toast erreur, état préservé
    await cdp.eval(`(() => {
      const input = document.getElementById('import-file-input');
      const dt = new DataTransfer();
      dt.items.add(new File(['{bad json'], 'bad.json', { type: 'application/json' }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
    })()`);
    await cdp.sleep(80);
    assert.match(await cdp.eval(`document.querySelector('.toast.error')?.textContent || ''`), /invalide/);
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr').length`), 10);

    // Import JSON valide v2 -> restaure
    parsed.companies['company-1'].settings.establishmentName = 'Importé OK';
    const validPayload = JSON.stringify(parsed);
    await cdp.eval(`(() => {
      const input = document.getElementById('import-file-input');
      const dt = new DataTransfer();
      dt.items.add(new File([${JSON.stringify(validPayload)}], 'ok.json', { type: 'application/json' }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
    })()`);
    await cdp.sleep(80);
    assert.equal(await cdp.eval(`document.getElementById('establishment-name-display').textContent`), 'Importé OK');
    assertNoErrors();
  });

  test('15. Sécurité XSS et récupération localStorage corrompu', async () => {
    // Récupération sur localStorage corrompu
    await cdp.resetAndLoad('{not valid json!!!');
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr').length`), 10);

    // Protection XSS sur les champs texte
    await cdp.eval(`window.__xss = false;`);
    const payload = `<img src=x onerror="window.__xss=true">`;
    await cdp.eval(`
      document.querySelector('.nav-tab[data-view="team"]').click();
      document.getElementById('btn-add-employee').click();
      document.getElementById('emp-name').value = ${JSON.stringify(payload)};
      document.getElementById('emp-role').value = ${JSON.stringify(payload)};
      document.getElementById('btn-save-employee').click();

      document.querySelector('.nav-tab[data-view="week"]').click();
      document.querySelector('#week-table-body tr:last-child .slot-cell').click();
      document.getElementById('shift-label').value = ${JSON.stringify(payload)};
      document.getElementById('shift-note').value = ${JSON.stringify(payload)};
      document.getElementById('btn-save-shift').click();

      document.querySelector('.nav-tab[data-view="day"]').click();
      document.querySelector('.nav-tab[data-view="month"]').click();
      document.querySelector('.nav-tab[data-view="settings"]').click();
      document.getElementById('setting-name').value = ${JSON.stringify(payload)};
      document.getElementById('settings-form').dispatchEvent(new Event('submit', { cancelable: true }));
    `);
    await cdp.sleep(100);
    assert.equal(await cdp.eval(`window.__xss`), false, 'Faille XSS détectée !');
    assertNoErrors();
  });

  test('16. Vérification BUG — Aperçu durée / calcul avec absence heures décimales & coupure chevauchante', async () => {
    await cdp.resetAndLoad();
    await cdp.eval(`document.getElementById('btn-clear-demo').click()`);

    // Pause supérieure à la durée du créneau -> ne doit pas devenir négatif
    await cdp.eval(`document.querySelector('#week-table-body tr:first-child .slot-cell').click()`);
    await cdp.eval(`
      document.getElementById('shift-start-1').value = '09:00';
      document.getElementById('shift-end-1').value = '10:00';
      document.getElementById('shift-break-start').value = '';
      document.getElementById('shift-break').value = '120';
      document.getElementById('shift-break').dispatchEvent(new Event('input'));
    `);
    assert.equal(await cdp.eval(`document.getElementById('shift-duration-preview').textContent.trim()`), 'Temps effectif : 0h');

    // Modale Employé : bouton supprimer caché quand un seul employé reste
    await cdp.eval(`
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      document.querySelector('.nav-tab[data-view="team"]').click();
      while (document.querySelectorAll('[data-edit-emp]').length > 1) {
        document.querySelector('[data-edit-emp]').click();
        document.getElementById('btn-delete-employee').click();
      }
      document.querySelector('[data-edit-emp]').click();
    `);
    assert.equal(await cdp.eval(`document.getElementById('btn-delete-employee').hidden`), true);
    assertNoErrors();
  });

  test('17. BUG CHECK — Import JSON avec entries: null rejeté proprement', async () => {
    await cdp.resetAndLoad();

    const badObj = JSON.stringify({ employees: [{ id: 'e1', name: 'Test', contractHours: 35, color: '#2563eb' }], entries: null });
    await cdp.eval(`(() => {
      const input = document.getElementById('import-file-input');
      const dt = new DataTransfer();
      dt.items.add(new File([${JSON.stringify(badObj)}], 'null-entries.json', { type: 'application/json' }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
    })()`);
    await cdp.sleep(100);

    const errToast = await cdp.eval(`document.querySelector('.toast.error')?.textContent || ''`);
    assert.match(errToast, /invalide/, `L'import avec entries: null n'a pas été rejeté`);
    const storedEntries = await cdp.eval(`(() => {
      const s = JSON.parse(localStorage.getItem('planning_equipe_standalone_v1'));
      return s.companies ? s.companies[s.activeCompanyId].entries : s.entries;
    })()`);
    assert.notEqual(
      storedEntries,
      null,
      'localStorage a été écrasé avec entries: null avant que le catch ne s\'exécute !'
    );
    assertNoErrors();
  });

  test('18. BUG CHECK — Soumission clavier (Entrée) dans la modale créneau', async () => {
    await cdp.resetAndLoad();

    await cdp.eval(`document.querySelector('#week-table-body tr:first-child .slot-cell').click()`);
    await cdp.eval(`document.getElementById('shift-label').value = 'TestEntree'`);

    const defaultPrevented = await cdp.eval(`(() => {
      const form = document.getElementById('shift-form');
      const ev = new Event('submit', { bubbles: true, cancelable: true });
      form.dispatchEvent(ev);
      return ev.defaultPrevented;
    })()`);
    assert.equal(defaultPrevented, true, 'shift-form n\'intercepte pas submit (appuyer sur Entrée recharge la page au lieu d\'enregistrer)');
  });

  test('19. Multi-entreprises : permutation en haut à gauche, isolation et persistance', async () => {
    await cdp.resetAndLoad();

    // État initial : Entreprise 1
    const c1 = await cdp.eval(`({
      title: document.getElementById('establishment-name-display').textContent,
      meta: document.getElementById('home-company-meta').textContent,
      rows: document.querySelectorAll('#week-table-body tr').length,
      shifts: document.querySelectorAll('.shift-pill').length,
      btn1Pressed: document.querySelector('[data-company-id="company-1"]').getAttribute('aria-pressed'),
      btn2Pressed: document.querySelector('[data-company-id="company-2"]').getAttribute('aria-pressed'),
      markIsC2: document.getElementById('brand-mark').classList.contains('is-company-2')
    })`);
    assert.equal(c1.title, 'Entreprise 1');
    assert.equal(c1.meta, '10 employés');
    assert.equal(c1.rows, 10);
    assert.ok(c1.shifts > 0);
    assert.equal(c1.btn1Pressed, 'true');
    assert.equal(c1.btn2Pressed, 'false');
    assert.equal(c1.markIsC2, false);

    // Faire une modif dans Entreprise 1 pour tester l'historique undo isolé
    await cdp.eval(`
      document.querySelector('[data-paint="tpl-matin"]').click();
      document.querySelector('#week-table-body tr:first-child .slot-cell').click();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    `);
    assert.equal(await cdp.eval(`document.getElementById('btn-undo').disabled`), false);

    // Permuter vers Entreprise 2
    await cdp.eval(`document.querySelector('[data-company-id="company-2"]').click()`);
    const c2 = await cdp.eval(`({
      title: document.getElementById('establishment-name-display').textContent,
      meta: document.getElementById('home-company-meta').textContent,
      rows: document.querySelectorAll('#week-table-body tr').length,
      shifts: document.querySelectorAll('.shift-pill').length,
      btn1Pressed: document.querySelector('[data-company-id="company-1"]').getAttribute('aria-pressed'),
      btn2Pressed: document.querySelector('[data-company-id="company-2"]').getAttribute('aria-pressed'),
      markIsC2: document.getElementById('brand-mark').classList.contains('is-company-2'),
      undoDisabled: document.getElementById('btn-undo').disabled
    })`);
    assert.equal(c2.title, 'Entreprise 2');
    assert.equal(c2.meta, '7 employés');
    assert.equal(c2.rows, 7);
    assert.equal(c2.shifts, 0);
    assert.equal(c2.btn1Pressed, 'false');
    assert.equal(c2.btn2Pressed, 'true');
    assert.equal(c2.markIsC2, true);
    assert.equal(c2.undoDisabled, true, 'L\'historique Undo doit être isolé par entreprise');

    // Renommer Entreprise 2 via le bouton Paramétrer de la page d'accueil
    await cdp.eval(`document.getElementById('btn-rename-company').click()`);
    assert.equal(await cdp.eval(`document.getElementById('view-settings').classList.contains('active')`), true);
    await cdp.eval(`
      document.getElementById('setting-name').value = 'Boutique Sud';
      document.getElementById('settings-form').dispatchEvent(new Event('submit', { cancelable: true }));
    `);
    assert.equal(await cdp.eval(`document.getElementById('company-name-2').textContent`), 'Boutique Sud');
    assert.equal(await cdp.eval(`document.getElementById('company-name-1').textContent`), 'Entreprise 1');

    // Ajouter un créneau dans Boutique Sud
    await cdp.eval(`
      document.querySelector('.nav-tab[data-view="week"]').click();
      document.querySelector('[data-paint="tpl-journee"]').click();
      document.querySelector('#week-table-body tr:first-child .slot-cell').click();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    `);
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 1);

    // Recharger la page : doit rester sur Boutique Sud avec son créneau
    await cdp.reload();
    assert.equal(await cdp.eval(`document.getElementById('establishment-name-display').textContent`), 'Boutique Sud');
    assert.equal(await cdp.eval(`document.querySelectorAll('.shift-pill').length`), 1);

    // Revenir sur Entreprise 1 : ses données et son undo sont intacts
    await cdp.eval(`document.querySelector('[data-company-id="company-1"]').click()`);
    assert.equal(await cdp.eval(`document.getElementById('establishment-name-display').textContent`), 'Entreprise 1');
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr').length`), 10);
    assert.ok(await cdp.eval(`document.querySelectorAll('.shift-pill').length`) > 1);
    assertNoErrors();
  });

  test('20. Migration automatique depuis sauvegarde v1 mono-entreprise', async () => {
    const legacyV1 = JSON.stringify({
      version: 1,
      settings: { establishmentName: 'Bistro Legacy', openHour: 8, closeHour: 22, minStaffPerDay: 2, minRestHours: 11, maxWeeklyHours: 48, maxDailyHours: 10 },
      employees: [{ id: 'emp-1', name: 'Alice', role: 'Chef', contractHours: 35, color: '#2563eb', phone: '', email: '' }],
      templates: [{ id: 'tpl-j', type: 'shift', label: 'Jour', color: '#2563eb', segments: [{ start: '09:00', end: '17:00' }], breakMinutes: 0 }],
      entries: { 'emp-1__2026-12-21': { type: 'shift', label: 'Jour', color: '#2563eb', segments: [{ start: '09:00', end: '17:00' }], breakMinutes: 0, note: '' } },
      demoDismissed: true
    });
    await cdp.resetAndLoad(legacyV1);

    assert.equal(await cdp.eval(`document.getElementById('establishment-name-display').textContent`), 'Bistro Legacy');
    assert.equal(await cdp.eval(`document.getElementById('company-name-1').textContent`), 'Bistro Legacy');
    assert.equal(await cdp.eval(`document.getElementById('company-name-2').textContent`), 'Entreprise 2');
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr').length`), 1);
    assert.equal(await cdp.eval(`document.getElementById('demo-banner').hidden`), true);

    // Bascule sur Entreprise 2 disponible et vierge
    await cdp.eval(`document.querySelector('[data-company-id="company-2"]').click()`);
    assert.equal(await cdp.eval(`document.getElementById('establishment-name-display').textContent`), 'Entreprise 2');
    assert.equal(await cdp.eval(`document.querySelectorAll('#week-table-body tr').length`), 7);
    assertNoErrors();
  });

  test('21. Pause planifiée (heure + durée), rendu hachuré en vue Journée, couverture et coupure', async () => {
    await cdp.resetAndLoad();
    await cdp.eval(`document.getElementById('btn-clear-demo').click()`);

    // 1. Créer un créneau 09:00–17:00 avec pause 12:00 (60 min) -> 7h effectif
    await cdp.eval(`document.querySelector('#week-table-body tr:first-child .slot-cell').click()`);
    await cdp.eval(`
      document.getElementById('shift-start-1').value = '09:00';
      document.getElementById('shift-end-1').value = '17:00';
      document.getElementById('shift-break-start').value = '12:00';
      document.getElementById('shift-break').value = '60';
      document.getElementById('shift-break-start').dispatchEvent(new Event('input'));
    `);
    assert.equal(
      await cdp.eval(`document.getElementById('shift-duration-preview').textContent.trim()`),
      'Temps effectif : 7h · Pause : 12:00–13:00 (60 min)'
    );

    // Alerte douce si la pause est hors du créneau
    await cdp.eval(`
      document.getElementById('shift-break-start').value = '07:00';
      document.getElementById('shift-break-start').dispatchEvent(new Event('input'));
    `);
    assert.match(await cdp.eval(`document.getElementById('shift-duration-preview').textContent`), /hors créneau/);

    // Remettre à 12:00 et enregistrer
    await cdp.eval(`
      document.getElementById('shift-break-start').value = '12:00';
      document.getElementById('btn-save-shift').click();
    `);

    // 2. Créer un créneau coupure (2 segments) sur le 2e employé le même jour
    await cdp.eval(`document.querySelector('#week-table-body tr:nth-child(2) .slot-cell').click()`);
    await cdp.eval(`
      document.getElementById('shift-split-toggle').checked = true;
      document.getElementById('shift-split-toggle').dispatchEvent(new Event('change'));
      document.getElementById('shift-start-1').value = '09:00';
      document.getElementById('shift-end-1').value = '12:00';
      document.getElementById('shift-start-2').value = '14:00';
      document.getElementById('shift-end-2').value = '18:00';
      document.getElementById('shift-break-start').value = '';
      document.getElementById('shift-break').value = '0';
      document.getElementById('btn-save-shift').click();
    `);

    // 3. Ouvrir le jour dans l'onglet Journée
    await cdp.eval(`document.querySelector('.day-head-btn').click()`);
    const dayInfo = await cdp.eval(`(() => {
      const brk = document.querySelector('.timeline-break');
      const style = brk ? getComputedStyle(brk) : null;
      const covNums = Array.from(document.querySelectorAll('.coverage-num')).map(e => Number(e.textContent));
      const row2Bars = document.querySelectorAll('.timeline-row:nth-child(3) .timeline-bar').length;
      return {
        hasBreak: !!brk,
        breakTitle: brk?.getAttribute('title') || '',
        bgImage: style?.backgroundImage || '',
        row2Bars,
        // openH = 7 -> index 2 = 9h, index 5 = 12h (pause + coupure => 0 présent !)
        cov9h: covNums[2],
        cov12h: covNums[5],
        cov14h: covNums[7]
      };
    })()`);

    assert.equal(dayInfo.hasBreak, true, 'La pause doit être visible sur la frise Journée');
    assert.match(dayInfo.breakTitle, /12:00–13:00/);
    assert.match(dayInfo.bgImage, /repeating-linear-gradient/, 'La pause doit apparaître en hachuré');
    assert.equal(dayInfo.row2Bars, 2, 'La coupure doit afficher 2 segments sur la frise');
    assert.equal(dayInfo.cov9h, 2, '2 personnes présentes à 9h');
    assert.equal(dayInfo.cov12h, 0, '0 personne présente à 12h (employé 1 en pause, employé 2 en coupure)');
    assert.equal(dayInfo.cov14h, 2, '2 personnes présentes à 14h');

    // 4. Vérifier que le modèle enregistre aussi breakStart
    await cdp.eval(`
      document.querySelector('.nav-tab[data-view="settings"]').click();
      document.getElementById('btn-add-template').click();
      document.getElementById('tpl-label').value = 'TestPause';
      document.getElementById('tpl-start-1').value = '08:00';
      document.getElementById('tpl-end-1').value = '16:00';
      document.getElementById('tpl-break-start').value = '11:30';
      document.getElementById('tpl-break').value = '45';
      document.getElementById('btn-save-template').click();
    `);
    assert.match(await cdp.eval(`document.getElementById('templates-list').textContent`), /pause 11:30 \(45m\)/);
    assertNoErrors();
  });
});
