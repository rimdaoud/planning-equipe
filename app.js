(() => {
  'use strict';

  const STORAGE_KEY = 'planning_equipe_standalone_v1';
  const MAX_HISTORY = 40;

  const COLOR_SWATCHES = [
    '#2563eb', '#0891b2', '#059669', '#65a30d',
    '#d97706', '#ea580c', '#dc2626', '#db2777',
    '#7c3aed', '#4f46e5', '#475569', '#0f172a'
  ];

  const ABSENCE_META = {
    OFF: { label: 'Repos', color: '#64748b' },
    CP: { label: 'Congé payé', color: '#059669' },
    MAL: { label: 'Maladie', color: '#dc2626' },
    REC: { label: 'Récupération', color: '#0891b2' },
    FOR: { label: 'Formation', color: '#7c3aed' },
    ABS: { label: 'Absence', color: '#d97706' }
  };

  const DEFAULT_EMPLOYEES = [
    { id: 'emp-caroline', name: 'Caroline', role: 'Responsable', contractHours: 35, color: '#2563eb', phone: '', email: '' },
    { id: 'emp-christophe', name: 'Christophe', role: 'Équipier polyvalent', contractHours: 35, color: '#0891b2', phone: '', email: '' },
    { id: 'emp-molly', name: 'Molly', role: 'Équipière polyvalente', contractHours: 35, color: '#db2777', phone: '', email: '' },
    { id: 'emp-angelica', name: 'Angelica', role: 'Équipière polyvalente', contractHours: 35, color: '#7c3aed', phone: '', email: '' },
    { id: 'emp-tom', name: 'Tom', role: 'Équipier polyvalent', contractHours: 35, color: '#059669', phone: '', email: '' },
    { id: 'emp-mathieu', name: 'Mathieu', role: 'Équipier polyvalent', contractHours: 35, color: '#d97706', phone: '', email: '' },
    { id: 'emp-christopher', name: 'Christopher', role: 'Équipier polyvalent', contractHours: 35, color: '#4f46e5', phone: '', email: '' },
    { id: 'emp-maxime', name: 'Maxime', role: 'Équipier polyvalent', contractHours: 35, color: '#ea580c', phone: '', email: '' },
    { id: 'emp-suzanne', name: 'Suzanne', role: 'Équipière polyvalente', contractHours: 35, color: '#0d9488', phone: '', email: '' },
    { id: 'emp-rime', name: 'Rime', role: 'Équipière polyvalente', contractHours: 35, color: '#be123c', phone: '', email: '' }
  ];

  const DEFAULT_TEMPLATES = [
    {
      id: 'tpl-matin',
      type: 'shift',
      label: 'Matin',
      color: '#0891b2',
      segments: [{ start: '07:00', end: '14:30' }],
      breakStart: '10:30',
      breakMinutes: 30
    },
    {
      id: 'tpl-journee',
      type: 'shift',
      label: 'Journée',
      color: '#2563eb',
      segments: [{ start: '09:00', end: '17:00' }],
      breakStart: '12:30',
      breakMinutes: 60
    },
    {
      id: 'tpl-apresmidi',
      type: 'shift',
      label: 'Après-midi',
      color: '#d97706',
      segments: [{ start: '13:00', end: '20:30' }],
      breakStart: '16:30',
      breakMinutes: 30
    },
    {
      id: 'tpl-soir',
      type: 'shift',
      label: 'Soir',
      color: '#7c3aed',
      segments: [{ start: '16:00', end: '22:30' }],
      breakStart: '19:00',
      breakMinutes: 30
    },
    {
      id: 'tpl-coupure',
      type: 'shift',
      label: 'Coupure',
      color: '#ea580c',
      segments: [
        { start: '09:00', end: '12:30' },
        { start: '16:00', end: '19:30' }
      ],
      breakStart: '',
      breakMinutes: 0
    },
    { id: 'tpl-off', type: 'absence', label: 'Repos', color: '#64748b', absenceCode: 'OFF', hours: 0 },
    { id: 'tpl-cp', type: 'absence', label: 'Congé payé', color: '#059669', absenceCode: 'CP', hours: 0 },
    { id: 'tpl-mal', type: 'absence', label: 'Maladie', color: '#dc2626', absenceCode: 'MAL', hours: 0 },
    { id: 'tpl-rec', type: 'absence', label: 'Récup.', color: '#0d9488', absenceCode: 'REC', hours: 0 },
    { id: 'tpl-for', type: 'absence', label: 'Formation', color: '#6366f1', absenceCode: 'FOR', hours: 7 }
  ];

  const DEFAULT_SETTINGS = {
    establishmentName: 'Entreprise 1',
    openHour: 7,
    closeHour: 23,
    minStaffPerDay: 4,
    minRestHours: 11,
    maxWeeklyHours: 48,
    maxDailyHours: 10
  };

  const COMPANY_IDS = ['company-1', 'company-2'];
  const COMPANY_ACCENTS = {
    'company-1': '#2563eb',
    'company-2': '#059669'
  };
  const DEFAULT_COMPANY_NAMES = {
    'company-1': 'Entreprise 1',
    'company-2': 'Entreprise 2'
  };
  const DEFAULT_EMPLOYEES_COMPANY_2 = [
    { id: 'emp-e2-1', name: 'Employé 1', role: 'Responsable', contractHours: 35, color: '#059669', phone: '', email: '' },
    { id: 'emp-e2-2', name: 'Employé 2', role: 'Équipier polyvalent', contractHours: 35, color: '#0891b2', phone: '', email: '' },
    { id: 'emp-e2-lucie', name: 'Lucie Bernard', role: 'Équipière polyvalente', contractHours: 35, color: '#2563eb', phone: '06 11 22 33 44', email: 'lucie.bernard@exemple.fr' },
    { id: 'emp-e2-karim', name: 'Karim Benali', role: 'Serveur', contractHours: 35, color: '#d97706', phone: '06 22 33 44 55', email: 'karim.benali@exemple.fr' },
    { id: 'emp-e2-chloe', name: 'Chloé Martin', role: 'Caissière', contractHours: 24, color: '#db2777', phone: '06 33 44 55 66', email: 'chloe.martin@exemple.fr' },
    { id: 'emp-e2-hugo', name: 'Hugo Lefèvre', role: 'Préparateur', contractHours: 35, color: '#7c3aed', phone: '06 44 55 66 77', email: 'hugo.lefevre@exemple.fr' },
    { id: 'emp-e2-ines', name: 'Inès Moreau', role: 'Équipière polyvalente', contractHours: 30, color: '#0d9488', phone: '06 55 66 77 88', email: 'ines.moreau@exemple.fr' }
  ];

  // ==================== ÉTAT ====================
  let store = null;
  let state = null;
  let currentView = 'week';
  let currentWeekStart = getMonday(new Date());
  let currentDay = toLocalNoon(new Date());
  let currentMonth = { year: currentDay.getFullYear(), month: currentDay.getMonth() };
  let activePaint = null; // null | templateId | '__ERASE__'
  let employeeFilter = '';
  let historyByCompany = {
    'company-1': { past: [], future: [] },
    'company-2': { past: [], future: [] }
  };
  let historyPast = historyByCompany['company-1'].past;
  let historyFuture = historyByCompany['company-1'].future;

  // Contextes modales
  let shiftModalCtx = null; // { empId, dateKey, entryType }
  let editingEmployeeId = null;
  let editingTemplateId = null;
  let dragSource = null; // { empId, dateKey }

  // Synchronisation & authentification Azure Static Web Apps
  let authUser = null;
  let remoteSyncEnabled = false;
  let remoteEtag = null;
  let syncTimer = null;
  let syncInFlight = false;
  let syncDirty = false;

  // ==================== UTILITAIRES ====================
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function toLocalNoon(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
  }

  function addDays(d, n) {
    const out = toLocalNoon(d);
    out.setDate(out.getDate() + n);
    return out;
  }

  function getMonday(d) {
    const out = toLocalNoon(d);
    const day = out.getDay(); // 0 = dim, 1 = lun
    const diff = day === 0 ? -6 : 1 - day;
    out.setDate(out.getDate() + diff);
    return out;
  }

  function formatDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }

  function getISOWeek(d) {
    const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    return Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  }

  function getWeekDates(weekStart) {
    return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  }

  function formatWeekRange(weekStart) {
    const end = addDays(weekStart, 6);
    const sameMonth = weekStart.getMonth() === end.getMonth();
    const sameYear = weekStart.getFullYear() === end.getFullYear();
    const monthLong = (d) => d.toLocaleDateString('fr-FR', { month: 'long' });
    if (sameMonth) {
      return `${weekStart.getDate()} – ${end.getDate()} ${monthLong(end)} ${end.getFullYear()}`;
    }
    if (sameYear) {
      return `${weekStart.getDate()} ${weekStart.toLocaleDateString('fr-FR', { month: 'short' })} – ${end.getDate()} ${end.toLocaleDateString('fr-FR', { month: 'short' })} ${end.getFullYear()}`;
    }
    return `${weekStart.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })} – ${end.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  }

  function timeToMinutes(t) {
    if (!t || typeof t !== 'string' || !t.includes(':')) return 0;
    const [h, m] = t.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function formatMinutes(min) {
    const neg = min < 0;
    const abs = Math.round(Math.abs(min));
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    const str = m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
    return neg ? `-${str}` : str;
  }

  function formatHoursDecimal(hours) {
    return formatMinutes(Math.round(hours * 60));
  }

  function getEntryMinutes(entry) {
    if (!entry) return 0;
    if (entry.type === 'absence') {
      return Math.round((Number(entry.hours) || 0) * 60);
    }
    const segs = Array.isArray(entry.segments) ? entry.segments : [];
    let total = 0;
    for (const seg of segs) {
      if (!seg.start || !seg.end) continue;
      let s = timeToMinutes(seg.start);
      let e = timeToMinutes(seg.end);
      if (e <= s) e += 1440; // passage minuit
      total += e - s;
    }
    total -= Number(entry.breakMinutes) || 0;
    return Math.max(0, total);
  }

  function getEntryBounds(entry) {
    // Renvoie { firstStartMin, lastEndMin } relatifs à 00:00 du jour de l'entrée
    if (!entry || entry.type !== 'shift' || !entry.segments || !entry.segments.length) return null;
    const first = entry.segments[0];
    const last = entry.segments[entry.segments.length - 1];
    let firstStart = timeToMinutes(first.start);
    let lastEnd = timeToMinutes(last.end);
    const lastStart = timeToMinutes(last.start);
    if (lastEnd <= lastStart) lastEnd += 1440;
    return { firstStart, lastEnd };
  }

  function getEntryKey(empId, dateKey) {
    return `${empId}__${dateKey}`;
  }

  function getEntry(empId, dateKey) {
    return state.entries[getEntryKey(empId, dateKey)] || null;
  }

  function setEntryDirect(empId, dateKey, entry) {
    const key = getEntryKey(empId, dateKey);
    if (!entry) {
      delete state.entries[key];
    } else {
      state.entries[key] = entry;
    }
  }

  function getInitials(name) {
    const clean = (name || '').trim();
    if (!clean) return '?';
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  function hexToRgba(hex, alpha = 0.13) {
    if (!hex || !hex.startsWith('#')) return `rgba(37, 99, 235, ${alpha})`;
    const clean = hex.slice(1);
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function darkenHex(hex, factor = 0.72) {
    if (!hex || !hex.startsWith('#')) return '#1e3a8a';
    const clean = hex.slice(1);
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    const r = Math.max(0, Math.floor(((num >> 16) & 255) * factor));
    const g = Math.max(0, Math.floor(((num >> 8) & 255) * factor));
    const b = Math.max(0, Math.floor((num & 255) * factor));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function minutesToTime(min) {
    const norm = ((Math.round(min) % 1440) + 1440) % 1440;
    const h = Math.floor(norm / 60);
    const m = norm % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function getBreakInterval(entry) {
    if (!entry || entry.type !== 'shift') return null;
    const dur = Math.max(0, Number(entry.breakMinutes) || 0);
    if (!entry.breakStart || dur <= 0) return null;
    let start = timeToMinutes(entry.breakStart);
    const bounds = getEntryBounds(entry);
    if (bounds && bounds.lastEnd > 1440 && start < bounds.firstStart) {
      start += 1440;
    }
    const end = start + dur;
    return { start, end, duration: dur, startStr: entry.breakStart, endStr: minutesToTime(end) };
  }

  function isBreakInsideSegments(entry, brk) {
    if (!brk || !entry || !Array.isArray(entry.segments)) return true;
    const bounds = getEntryBounds(entry);
    return entry.segments.some(seg => {
      if (!seg.start || !seg.end) return false;
      let s = timeToMinutes(seg.start);
      let e = timeToMinutes(seg.end);
      if (e <= s) e += 1440;
      if (bounds && bounds.lastEnd > 1440 && e <= bounds.firstStart) {
        s += 1440;
        e += 1440;
      }
      return brk.start >= s && brk.end <= e;
    });
  }

  function buildEntryFromTemplate(tpl) {
    if (tpl.type === 'absence') {
      return {
        type: 'absence',
        templateId: tpl.id,
        label: tpl.label,
        color: tpl.color,
        absenceCode: tpl.absenceCode || 'OFF',
        hours: Number(tpl.hours) || 0,
        note: ''
      };
    }
    return {
      type: 'shift',
      templateId: tpl.id,
      label: tpl.label,
      color: tpl.color,
      segments: clone(tpl.segments),
      breakStart: tpl.breakStart || '',
      breakMinutes: Number(tpl.breakMinutes) || 0,
      note: ''
    };
  }

  // ==================== PERSISTANCE & HISTORIQUE ====================
  function isValidEntriesObject(val) {
    return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
  }

  function isValidCompanyState(obj) {
    return Boolean(obj) && Array.isArray(obj.employees) && isValidEntriesObject(obj.entries);
  }

  function createDefaultState(companyId = 'company-1') {
    const isSecond = companyId === 'company-2';
    return {
      version: 1,
      settings: {
        ...clone(DEFAULT_SETTINGS),
        establishmentName: DEFAULT_COMPANY_NAMES[companyId] || DEFAULT_SETTINGS.establishmentName,
        minStaffPerDay: isSecond ? 2 : DEFAULT_SETTINGS.minStaffPerDay
      },
      employees: clone(isSecond ? DEFAULT_EMPLOYEES_COMPANY_2 : DEFAULT_EMPLOYEES),
      templates: clone(DEFAULT_TEMPLATES),
      entries: {},
      demoDismissed: false,
      isDemoLoaded: false,
      lastSavedAt: new Date().toISOString()
    };
  }

  function normalizeCompanyState(companyId, rawObj) {
    const defaults = createDefaultState(companyId);
    return {
      ...defaults,
      ...rawObj,
      settings: { ...defaults.settings, ...(rawObj?.settings || {}) },
      templates: Array.isArray(rawObj?.templates) && rawObj.templates.length > 0
        ? rawObj.templates
        : defaults.templates
    };
  }

  function createDefaultStore() {
    return {
      version: 2,
      activeCompanyId: 'company-1',
      demoDismissed: false,
      companies: {
        'company-1': createDefaultState('company-1'),
        'company-2': createDefaultState('company-2')
      },
      lastSavedAt: new Date().toISOString()
    };
  }

  function syncActiveCompanyRefs() {
    if (!COMPANY_IDS.includes(store.activeCompanyId)) {
      store.activeCompanyId = 'company-1';
    }
    state = store.companies[store.activeCompanyId];
    if (!historyByCompany[store.activeCompanyId]) {
      historyByCompany[store.activeCompanyId] = { past: [], future: [] };
    }
    historyPast = historyByCompany[store.activeCompanyId].past;
    historyFuture = historyByCompany[store.activeCompanyId].future;
  }

  function slugify(str) {
    return String(str || 'entreprise')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'entreprise';
  }

  function populateSampleWeek(weekStart, overwrite = true) {
    const dates = getWeekDates(weekStart).map(formatDateKey);
    const tplMap = Object.fromEntries(state.templates.map(t => [t.id, t]));
    const fallback = (id, alt) => tplMap[id] || tplMap[alt] || state.templates[0];

    // Motifs équilibrés (~32-35h / employé, repos respectés, couverture 7j/7)
    const patterns = [
      ['tpl-journee', 'tpl-journee', 'tpl-journee', 'tpl-journee', 'tpl-journee', 'tpl-off', 'tpl-off'], // Caroline
      ['tpl-matin', 'tpl-matin', 'tpl-off', 'tpl-matin', 'tpl-matin', 'tpl-matin', 'tpl-off'], // Christophe
      ['tpl-apresmidi', 'tpl-apresmidi', 'tpl-apresmidi', 'tpl-off', 'tpl-off', 'tpl-apresmidi', 'tpl-apresmidi'], // Molly
      ['tpl-off', 'tpl-matin', 'tpl-matin', 'tpl-matin', 'tpl-off', 'tpl-journee', 'tpl-journee'], // Angelica
      ['tpl-matin', 'tpl-off', 'tpl-apresmidi', 'tpl-apresmidi', 'tpl-apresmidi', 'tpl-off', 'tpl-apresmidi'], // Tom
      ['tpl-journee', 'tpl-journee', 'tpl-off', 'tpl-off', 'tpl-journee', 'tpl-soir', 'tpl-soir'], // Mathieu
      ['tpl-soir', 'tpl-soir', 'tpl-soir', 'tpl-soir', 'tpl-soir', 'tpl-off', 'tpl-off'], // Christopher
      ['tpl-off', 'tpl-off', 'tpl-coupure', 'tpl-coupure', 'tpl-matin', 'tpl-matin', 'tpl-matin'], // Maxime
      ['tpl-apresmidi', 'tpl-off', 'tpl-off', 'tpl-journee', 'tpl-journee', 'tpl-apresmidi', 'tpl-apresmidi'], // Suzanne
      ['tpl-cp', 'tpl-cp', 'tpl-matin', 'tpl-off', 'tpl-journee', 'tpl-soir', 'tpl-off'] // Rime
    ];

    state.employees.forEach((emp, idx) => {
      const pattern = patterns[idx % patterns.length];
      dates.forEach((dk, dIdx) => {
        if (!overwrite && getEntry(emp.id, dk)) return;
        const tpl = fallback(pattern[dIdx], 'tpl-journee');
        if (tpl) {
          setEntryDirect(emp.id, dk, buildEntryFromTemplate(tpl));
        }
      });
    });
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Format v2 multi-entreprises
        if (parsed && parsed.companies && typeof parsed.companies === 'object' && !Array.isArray(parsed.companies)) {
          const c1 = parsed.companies['company-1'];
          const c2 = parsed.companies['company-2'];
          store = {
            version: 2,
            activeCompanyId: COMPANY_IDS.includes(parsed.activeCompanyId) ? parsed.activeCompanyId : 'company-1',
            demoDismissed: Boolean(parsed.demoDismissed),
            companies: {
              'company-1': isValidCompanyState(c1) ? normalizeCompanyState('company-1', c1) : createDefaultState('company-1'),
              'company-2': isValidCompanyState(c2) ? normalizeCompanyState('company-2', c2) : createDefaultState('company-2')
            },
            lastSavedAt: parsed.lastSavedAt || new Date().toISOString()
          };
          syncActiveCompanyRefs();
          return;
        }
        // Migration automatique depuis l'ancien format mono-entreprise (v1)
        if (isValidCompanyState(parsed) && parsed.settings) {
          store = {
            version: 2,
            activeCompanyId: 'company-1',
            demoDismissed: Boolean(parsed.demoDismissed),
            companies: {
              'company-1': normalizeCompanyState('company-1', parsed),
              'company-2': createDefaultState('company-2')
            },
            lastSavedAt: parsed.lastSavedAt || new Date().toISOString()
          };
          syncActiveCompanyRefs();
          saveState(false);
          return;
        }
      }
    } catch (e) {
      console.warn('Erreur lecture localStorage:', e);
    }

    store = createDefaultStore();
    syncActiveCompanyRefs();
    populateSampleWeek(currentWeekStart, true);
    state.isDemoLoaded = true;
    saveState(false);
  }

  function updateSaveStatus(text, status = 'ok', animate = false) {
    const dot = document.getElementById('save-indicator');
    const txt = document.getElementById('save-text');
    if (dot) {
      dot.classList.remove('syncing', 'error');
      if (status === 'syncing') dot.classList.add('syncing');
      else if (status === 'error') dot.classList.add('error');
      if (animate) {
        dot.classList.add('pulse');
        setTimeout(() => dot.classList.remove('pulse'), 300);
      }
    }
    if (txt) txt.textContent = text;
  }

  function formatHHMM(date = new Date()) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  function saveState(animate = true, skipRemote = false) {
    const nowIso = new Date().toISOString();
    state.lastSavedAt = nowIso;
    store.lastSavedAt = nowIso;
    store.companies[store.activeCompanyId] = state;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      if (remoteSyncEnabled && !skipRemote) {
        scheduleRemoteSave();
      } else if (!remoteSyncEnabled) {
        updateSaveStatus(`Enregistré localement · ${formatHHMM()}`, 'ok', animate);
      }
    } catch (e) {
      showToast('Impossible d\'enregistrer localement (stockage plein ?)', 'error');
    }
  }

  function applyRemoteStore(remoteData) {
    if (!remoteData || !remoteData.companies) return;
    const prevActive = store?.activeCompanyId;
    const c1 = remoteData.companies['company-1'];
    const c2 = remoteData.companies['company-2'];
    store = {
      version: 2,
      activeCompanyId: COMPANY_IDS.includes(prevActive)
        ? prevActive
        : (COMPANY_IDS.includes(remoteData.activeCompanyId) ? remoteData.activeCompanyId : 'company-1'),
      demoDismissed: Boolean(remoteData.demoDismissed),
      companies: {
        'company-1': isValidCompanyState(c1) ? normalizeCompanyState('company-1', c1) : createDefaultState('company-1'),
        'company-2': isValidCompanyState(c2) ? normalizeCompanyState('company-2', c2) : createDefaultState('company-2')
      },
      lastSavedAt: remoteData.lastSavedAt || new Date().toISOString()
    };
    syncActiveCompanyRefs();
    saveState(false, true);
    renderCurrentView();
    const demoBanner = document.getElementById('demo-banner');
    if (demoBanner && store.demoDismissed) demoBanner.hidden = true;
  }

  async function pullFromServer(manual = false) {
    if (!remoteSyncEnabled) return;
    try {
      updateSaveStatus('Synchronisation…', 'syncing');
      const res = await fetch('/api/planning', { cache: 'no-store', credentials: 'same-origin' });
      if (res.status === 401) {
        window.location.href = '/.auth/login/github';
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      if (payload.exists && payload.data) {
        remoteEtag = payload.etag || null;
        applyRemoteStore(payload.data);
        const by = payload.updatedBy ? ` (${payload.updatedBy})` : '';
        updateSaveStatus(`Synchronisé · ${formatHHMM()}${by}`, 'ok', true);
        if (manual) showToast('Planning synchronisé', 'success');
      } else {
        await pushToServer();
      }
    } catch (e) {
      updateSaveStatus('Hors ligne · sauvegarde locale', 'error');
      if (manual) showToast('Impossible de joindre le serveur', 'error');
    }
  }

  function scheduleRemoteSave() {
    if (!remoteSyncEnabled) return;
    syncDirty = true;
    updateSaveStatus('Synchronisation…', 'syncing');
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncTimer = null;
      pushToServer();
    }, 600);
  }

  async function pushToServer() {
    if (!remoteSyncEnabled || syncInFlight) return;
    syncInFlight = true;
    syncDirty = false;
    try {
      const res = await fetch('/api/planning', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: store, etag: remoteEtag })
      });
      if (res.status === 401) {
        window.location.href = '/.auth/login/github';
        return;
      }
      const payload = await res.json().catch(() => ({}));
      if (res.status === 409 && payload.data) {
        remoteEtag = payload.etag || null;
        applyRemoteStore(payload.data);
        updateSaveStatus(`Conflit résolu · ${formatHHMM()}`, 'syncing', true);
        showToast('Modifié par un autre utilisateur : dernière version rechargée', 'info');
        return;
      }
      if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
      remoteEtag = payload.etag || remoteEtag;
      updateSaveStatus(`Synchronisé · ${formatHHMM()}`, 'ok', true);
    } catch (e) {
      updateSaveStatus('Erreur sync · sauvé en local', 'error');
      showToast('Erreur de synchronisation serveur (données sauvées localement)', 'error');
    } finally {
      syncInFlight = false;
      if (syncDirty) scheduleRemoteSave();
    }
  }

  async function initRemoteSync() {
    // En mode fichier local (file://), rester silencieusement 100 % autonome
    if (window.location.protocol === 'file:') return;
    try {
      const res = await fetch('/.auth/me', { cache: 'no-store', credentials: 'same-origin' });
      if (!res.ok) return;
      const body = await res.json();
      const principal = body?.clientPrincipal;
      if (!principal) return;

      authUser = principal;
      const pill = document.getElementById('auth-user-pill');
      const nameEl = document.getElementById('auth-user-name');
      const syncBtn = document.getElementById('btn-sync-now');
      if (nameEl) nameEl.textContent = principal.userDetails || 'Connecté';
      if (pill) pill.hidden = false;
      if (syncBtn) syncBtn.hidden = false;

      remoteSyncEnabled = true;
      await pullFromServer(false);
    } catch {
      // Hors Azure Static Web Apps : rester en mode local autonome
    }
  }

  function createHistorySnapshot() {
    return {
      entries: clone(state.entries),
      employees: clone(state.employees)
    };
  }

  function applyHistorySnapshot(snapshot) {
    state.entries = clone(snapshot.entries);
    state.employees = clone(snapshot.employees);
  }

  function pushHistory() {
    historyPast.push(createHistorySnapshot());
    if (historyPast.length > MAX_HISTORY) historyPast.shift();
    historyFuture = [];
    updateUndoRedoButtons();
  }

  function updateUndoRedoButtons() {
    const undoBtn = document.getElementById('btn-undo');
    const redoBtn = document.getElementById('btn-redo');
    if (undoBtn) undoBtn.disabled = historyPast.length === 0;
    if (redoBtn) redoBtn.disabled = historyFuture.length === 0;
  }

  function undo() {
    if (!historyPast.length) return;
    historyFuture.push(createHistorySnapshot());
    applyHistorySnapshot(historyPast.pop());
    saveState();
    updateUndoRedoButtons();
    renderCurrentView();
    showToast('Modification annulée');
  }

  function redo() {
    if (!historyFuture.length) return;
    historyPast.push(createHistorySnapshot());
    applyHistorySnapshot(historyFuture.pop());
    saveState();
    updateUndoRedoButtons();
    renderCurrentView();
    showToast('Modification rétablie');
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  // ==================== ANALYSE & ALERTES ====================
  function analyzeWeek(weekDates) {
    const alerts = [];
    const cellIssues = new Set(); // "empId__dateKey"
    const minRestMin = (Number(state.settings.minRestHours) || 0) * 60;
    const maxDailyMin = (Number(state.settings.maxDailyHours) || 24) * 60;
    const maxWeeklyMin = (Number(state.settings.maxWeeklyHours) || 80) * 60;
    const minStaff = Number(state.settings.minStaffPerDay) || 0;

    let totalWeekMin = 0;
    let totalContractMin = 0;
    let totalOvertimeMin = 0;
    let totalShiftsCount = 0;
    let activeEmpCount = 0;

    const empMinutes = {};
    const dayStats = weekDates.map(() => ({ staff: 0, minutes: 0 }));

    state.employees.forEach(emp => {
      const contractMin = Math.round((Number(emp.contractHours) || 0) * 60);
      totalContractMin += contractMin;
      let sumMin = 0;
      let workedAny = false;

      weekDates.forEach((d, idx) => {
        const dk = formatDateKey(d);
        const entry = getEntry(emp.id, dk);
        const mins = getEntryMinutes(entry);
        sumMin += mins;

        if (entry && entry.type === 'shift') {
          workedAny = true;
          totalShiftsCount++;
          dayStats[idx].staff++;
          dayStats[idx].minutes += mins;

          if (mins > maxDailyMin) {
            cellIssues.add(getEntryKey(emp.id, dk));
            alerts.push({
              level: 'danger',
              type: 'Durée jour',
              text: `${emp.name} dépasse ${formatHoursDecimal(state.settings.maxDailyHours)} le ${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} (${formatMinutes(mins)}).`
            });
          }

          // Repos minimal depuis la veille
          if (minRestMin > 0) {
            const prevKey = formatDateKey(addDays(d, -1));
            const prevEntry = getEntry(emp.id, prevKey);
            const prevBounds = getEntryBounds(prevEntry);
            const curBounds = getEntryBounds(entry);
            if (prevBounds && curBounds) {
              const restMin = (1440 - prevBounds.lastEnd) + curBounds.firstStart;
              if (restMin < minRestMin) {
                cellIssues.add(getEntryKey(emp.id, dk));
                alerts.push({
                  level: 'danger',
                  type: 'Repos < ' + state.settings.minRestHours + 'h',
                  text: `${emp.name} n'a que ${formatMinutes(restMin)} de repos avant le ${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}.`
                });
              }
            }
          }
        } else if (entry && entry.type === 'absence' && mins > 0) {
          dayStats[idx].minutes += mins;
        }
      });

      empMinutes[emp.id] = sumMin;
      totalWeekMin += sumMin;
      if (workedAny) activeEmpCount++;

      if (contractMin > 0 && sumMin > contractMin) {
        totalOvertimeMin += (sumMin - contractMin);
        alerts.push({
          level: sumMin > maxWeeklyMin ? 'danger' : 'warning',
          type: sumMin > maxWeeklyMin ? 'Max hebdo' : 'Heures sup.',
          text: `${emp.name} totalise ${formatMinutes(sumMin)} (contrat ${formatMinutes(contractMin)}, +${formatMinutes(sumMin - contractMin)}).`
        });
      }
    });

    weekDates.forEach((d, idx) => {
      if (minStaff > 0 && dayStats[idx].staff < minStaff) {
        alerts.push({
          level: 'warning',
          type: 'Sous-effectif',
          text: `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })} : ${dayStats[idx].staff} personne(s) planifiée(s) (minimum souhaité : ${minStaff}).`
        });
      }
    });

    return {
      alerts,
      cellIssues,
      empMinutes,
      dayStats,
      totalWeekMin,
      totalContractMin,
      totalOvertimeMin,
      totalShiftsCount,
      activeEmpCount
    };
  }

  // ==================== RENDU VUE SEMAINE ====================
  function renderWeekView() {
    const weekDates = getWeekDates(currentWeekStart);
    const todayKey = formatDateKey(new Date());
    const analysis = analyzeWeek(weekDates);

    // Titres & badges
    document.getElementById('week-number-badge').textContent = `S${String(getISOWeek(currentWeekStart)).padStart(2, '0')}`;
    document.getElementById('week-range-label').textContent = formatWeekRange(currentWeekStart);
    document.getElementById('week-date-picker').value = formatDateKey(currentWeekStart);
    document.getElementById('establishment-name-display').textContent = state.settings.establishmentName;
    document.getElementById('print-establishment').textContent = state.settings.establishmentName;
    document.getElementById('print-period').textContent = `Planning Semaine ${getISOWeek(currentWeekStart)} — ${formatWeekRange(currentWeekStart)}`;
    document.getElementById('print-meta').textContent = `Total équipe : ${formatMinutes(analysis.totalWeekMin)} · ${state.employees.length} employés`;

    // KPIs
    document.getElementById('kpi-total-hours').textContent = formatMinutes(analysis.totalWeekMin);
    document.getElementById('kpi-contract-hours').textContent = `/ ${formatMinutes(analysis.totalContractMin)} contrat`;
    document.getElementById('kpi-active-employees').textContent = `${analysis.activeEmpCount}/${state.employees.length}`;
    document.getElementById('kpi-shifts-count').textContent = `${analysis.totalShiftsCount} créneau${analysis.totalShiftsCount > 1 ? 'x' : ''}`;
    document.getElementById('kpi-overtime').textContent = formatMinutes(analysis.totalOvertimeMin);

    const alertCard = document.getElementById('kpi-alerts-btn');
    const dangerCount = analysis.alerts.filter(a => a.level === 'danger').length;
    alertCard.classList.remove('has-warning', 'has-danger');
    document.getElementById('kpi-alerts-count').textContent = analysis.alerts.length;
    if (dangerCount > 0) {
      alertCard.classList.add('has-danger');
      document.getElementById('kpi-alerts-sub').textContent = `${dangerCount} critique${dangerCount > 1 ? 's' : ''} · Voir`;
    } else if (analysis.alerts.length > 0) {
      alertCard.classList.add('has-warning');
      document.getElementById('kpi-alerts-sub').textContent = 'À vérifier · Voir';
    } else {
      document.getElementById('kpi-alerts-sub').textContent = 'Tout est conforme';
    }

    // Liste d'alertes
    const alertsList = document.getElementById('alerts-list');
    if (analysis.alerts.length === 0) {
      alertsList.innerHTML = `<li class="alert-item" style="background:var(--success-soft);color:#065f46;">Aucune alerte de conformité sur cette semaine.</li>`;
    } else {
      alertsList.innerHTML = analysis.alerts
        .map(a => `<li class="alert-item ${a.level}"><span class="alert-badge">${esc(a.type)}</span><span>${esc(a.text)}</span></li>`)
        .join('');
    }

    // Barre pinceau
    renderPaintBar();

    // En-tête du tableau
    const head = document.getElementById('week-table-head');
    head.innerHTML = `<th class="col-employee">Employé (${state.employees.length})</th>` +
      weekDates.map(d => {
        const dk = formatDateKey(d);
        const isToday = dk === todayKey;
        const isWeekend = d.getDay() === 0 || d.getDay() === 6;
        const dayName = d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
        const dayNum = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '');
        return `<th class="${isToday ? 'is-today' : ''} ${isWeekend ? 'is-weekend' : ''}">
          <button type="button" class="day-head-btn" data-goto-day="${dk}" title="Voir la frise horaire de ce jour">
            <span class="day-head-name">${esc(dayName)}</span>
            <span class="day-head-date">${esc(dayNum)}</span>
          </button>
        </th>`;
      }).join('') +
      `<th class="col-total">Total sem.</th>`;

    // Corps du tableau
    const filter = employeeFilter.trim().toLowerCase();
    const visibleEmployees = state.employees.filter(emp =>
      !filter ||
      emp.name.toLowerCase().includes(filter) ||
      (emp.role || '').toLowerCase().includes(filter)
    );

    const tbody = document.getElementById('week-table-body');
    if (visibleEmployees.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:30px;color:var(--text-muted);">Aucun employé ne correspond à votre filtre.</td></tr>`;
    } else {
      tbody.innerHTML = visibleEmployees.map(emp => {
        const empMin = analysis.empMinutes[emp.id] || 0;
        const contractMin = Math.round((Number(emp.contractHours) || 0) * 60);
        const deltaMin = empMin - contractMin;
        const maxWeeklyMin = (Number(state.settings.maxWeeklyHours) || 80) * 60;
        let deltaClass = 'ok';
        let deltaText = 'OK';
        if (empMin > maxWeeklyMin) {
          deltaClass = 'danger';
          deltaText = `+${formatMinutes(deltaMin)} !`;
        } else if (deltaMin > 0) {
          deltaClass = 'over';
          deltaText = `+${formatMinutes(deltaMin)}`;
        } else if (deltaMin < 0) {
          deltaClass = 'under';
          deltaText = formatMinutes(deltaMin);
        }

        const cells = weekDates.map(d => {
          const dk = formatDateKey(d);
          const isToday = dk === todayKey;
          const isWeekend = d.getDay() === 0 || d.getDay() === 6;
          const entry = getEntry(emp.id, dk);
          const hasIssue = analysis.cellIssues.has(getEntryKey(emp.id, dk));

          return `<td class="slot-cell ${isToday ? 'is-today' : ''} ${isWeekend ? 'is-weekend' : ''}" data-emp-id="${esc(emp.id)}" data-date="${dk}">
            ${entry ? renderShiftPill(entry, hasIssue, emp.id, dk) : `<div class="slot-empty-hint">+</div>`}
          </td>`;
        }).join('');

        return `<tr>
          <td class="emp-cell">
            <div class="emp-cell-inner">
              <div class="avatar" style="background:${esc(emp.color)}">${esc(getInitials(emp.name))}</div>
              <div class="emp-info">
                <span class="emp-name">${esc(emp.name)}</span>
                <span class="emp-role">${esc(emp.role || `${emp.contractHours}h/sem`)}</span>
              </div>
            </div>
          </td>
          ${cells}
          <td class="total-cell">
            <div class="total-hours">${formatMinutes(empMin)}</div>
            <div class="total-contract">/ ${formatMinutes(contractMin)}</div>
            <span class="total-delta ${deltaClass}">${esc(deltaText)}</span>
          </td>
        </tr>`;
      }).join('');
    }

    // Pied de tableau
    const minStaff = Number(state.settings.minStaffPerDay) || 0;
    const foot = document.getElementById('week-table-foot');
    foot.innerHTML = `<td class="foot-label">Effectif / Heures</td>` +
      analysis.dayStats.map(s => {
        const under = minStaff > 0 && s.staff < minStaff;
        return `<td>
          <div class="foot-staff ${under ? 'under-min' : ''}">${s.staff} pers.</div>
          <div class="foot-hours">${formatMinutes(s.minutes)}</div>
        </td>`;
      }).join('') +
      `<td>
        <div class="foot-staff">${formatMinutes(analysis.totalWeekMin)}</div>
        <div class="foot-hours">${analysis.totalShiftsCount} crén.</div>
      </td>`;

    // Bind clics & drag-drop
    tbody.querySelectorAll('.slot-cell').forEach(cell => {
      const empId = cell.dataset.empId;
      const dateKey = cell.dataset.date;

      cell.addEventListener('click', () => handleCellClick(empId, dateKey));
      cell.addEventListener('dragover', (e) => {
        if (!dragSource) return;
        e.preventDefault();
        cell.classList.add('drag-over');
      });
      cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));
      cell.addEventListener('drop', (e) => {
        e.preventDefault();
        cell.classList.remove('drag-over');
        if (!dragSource) return;
        if (dragSource.empId === empId && dragSource.dateKey === dateKey) return;

        const srcEntry = getEntry(dragSource.empId, dragSource.dateKey);
        if (!srcEntry) return;
        const copyMode = e.altKey || e.ctrlKey;
        pushHistory();
        const prevTarget = getEntry(empId, dateKey);
        setEntryDirect(empId, dateKey, clone(srcEntry));
        if (!copyMode) {
          setEntryDirect(dragSource.empId, dragSource.dateKey, prevTarget ? clone(prevTarget) : null);
        }
        saveState();
        renderWeekView();
        showToast(copyMode ? 'Créneau copié' : 'Créneau déplacé', 'success');
        dragSource = null;
      });
    });

    tbody.querySelectorAll('.shift-pill').forEach(pill => {
      pill.addEventListener('dragstart', (e) => {
        dragSource = { empId: pill.dataset.empId, dateKey: pill.dataset.date };
        e.dataTransfer.effectAllowed = 'copyMove';
        e.dataTransfer.setData('text/plain', 'shift');
      });
      pill.addEventListener('dragend', () => {
        dragSource = null;
        document.querySelectorAll('.slot-cell.drag-over').forEach(c => c.classList.remove('drag-over'));
      });
    });

    head.querySelectorAll('[data-goto-day]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentDay = parseDateKey(btn.dataset.gotoDay);
        switchView('day');
      });
    });
  }

  function renderShiftPill(entry, hasIssue, empId, dateKey) {
    const color = entry.color || (entry.type === 'absence' ? '#64748b' : '#2563eb');
    const bg = hexToRgba(color, entry.type === 'absence' ? 0.11 : 0.14);
    const textCol = darkenHex(color, 0.72);
    const mins = getEntryMinutes(entry);
    const durStr = mins > 0 ? formatMinutes(mins) : '';

    let timesHtml = '';
    if (entry.type === 'shift') {
      const segs = Array.isArray(entry.segments) ? entry.segments : [];
      timesHtml = segs.map(s => `${esc(s.start)}–${esc(s.end)}`).join('<br>');
    } else {
      timesHtml = `<span style="color:var(--text-muted);font-size:11px;">${esc(entry.absenceCode || 'ABS')}</span>`;
    }

    let pillTitle = '';
    if (entry.type === 'shift') {
      const brk = getBreakInterval(entry);
      if (brk) pillTitle = `Pause : ${brk.startStr}–${brk.endStr} (${brk.duration} min)`;
      else if (Number(entry.breakMinutes) > 0) pillTitle = `Pause : ${entry.breakMinutes} min`;
    }

    return `<div class="shift-pill ${entry.type === 'absence' ? 'is-absence' : ''} ${hasIssue ? 'has-issue' : ''}"
      draggable="true"
      data-emp-id="${esc(empId)}"
      data-date="${esc(dateKey)}"
      ${pillTitle ? `title="${esc(pillTitle)}"` : ''}
      style="--shift-color:${esc(color)};--shift-bg:${bg};--shift-text:${textCol}">
      ${hasIssue ? '<span class="shift-issue-dot" title="Point de vigilance détecté">!</span>' : ''}
      <div class="shift-pill-top">
        <span class="shift-label">${esc(entry.label || (entry.type === 'absence' ? 'Absence' : 'Créneau'))}</span>
        ${durStr ? `<span class="shift-dur">${esc(durStr)}</span>` : ''}
      </div>
      <div class="shift-times">${timesHtml}</div>
      ${entry.note ? `<div class="shift-note">${esc(entry.note)}</div>` : ''}
    </div>`;
  }

  function renderPaintBar() {
    const container = document.getElementById('paint-chips');
    const hint = document.getElementById('paint-hint');
    document.body.classList.toggle('paint-mode-active', activePaint !== null);

    let html = state.templates.map(tpl => {
      const active = activePaint === tpl.id;
      const short = tpl.type === 'shift' && tpl.segments.length
        ? `${tpl.segments[0].start.slice(0, 5)}`
        : '';
      return `<button type="button" class="paint-chip ${active ? 'active' : ''}" data-paint="${esc(tpl.id)}" title="Cliquez puis cliquez sur les cases pour appliquer ${esc(tpl.label)}">
        <span class="chip-dot" style="background:${esc(tpl.color)}"></span>
        <span>${esc(tpl.label)}${short ? ` · ${short}` : ''}</span>
      </button>`;
    }).join('');

    html += `<button type="button" class="paint-chip eraser ${activePaint === '__ERASE__' ? 'active' : ''}" data-paint="__ERASE__" title="Effacer en 1 clic">
      Gomme
    </button>`;

    if (activePaint !== null) {
      html += `<button type="button" class="paint-chip" data-paint="__OFF__">Terminer</button>`;
      hint.textContent = activePaint === '__ERASE__'
        ? 'Mode gomme actif — cliquez une case pour l\'effacer (Échap pour quitter)'
        : 'Mode pinceau actif — cliquez sur les cases pour remplir (Échap pour quitter)';
    } else {
      hint.textContent = 'Cliquez une case pour éditer · Glissez pour déplacer (Alt pour copier)';
    }

    container.innerHTML = html;
    container.querySelectorAll('[data-paint]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.paint;
        if (val === '__OFF__' || val === activePaint) {
          activePaint = null;
        } else {
          activePaint = val;
        }
        renderPaintBar();
      });
    });
  }

  function handleCellClick(empId, dateKey) {
    if (activePaint === '__ERASE__') {
      if (getEntry(empId, dateKey)) {
        pushHistory();
        setEntryDirect(empId, dateKey, null);
        saveState();
        renderWeekView();
      }
      return;
    }

    if (activePaint) {
      const tpl = state.templates.find(t => t.id === activePaint);
      if (tpl) {
        pushHistory();
        setEntryDirect(empId, dateKey, buildEntryFromTemplate(tpl));
        saveState();
        renderWeekView();
        return;
      }
    }

    openShiftModal(empId, dateKey);
  }

  // ==================== RENDU VUE JOURNÉE ====================
  function renderDayView() {
    const dk = formatDateKey(currentDay);
    const label = currentDay.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    document.getElementById('day-label').textContent = label;
    document.getElementById('day-date-picker').value = dk;

    let openH = Math.max(0, Math.min(22, Number(state.settings.openHour) || 7));
    let closeH = Math.max(openH + 2, Math.min(24, Number(state.settings.closeHour) || 23));

    // Étendre si un créneau dépasse la plage configurée
    state.employees.forEach(emp => {
      const entry = getEntry(emp.id, dk);
      const b = getEntryBounds(entry);
      if (b) {
        openH = Math.min(openH, Math.floor(b.firstStart / 60));
        closeH = Math.max(closeH, Math.min(24, Math.ceil(b.lastEnd / 60)));
      }
    });

    const totalHours = Math.max(1, closeH - openH);
    const totalRangeMin = totalHours * 60;
    const coverage = Array(totalHours).fill(0);
    let presentCount = 0;
    let totalDayMin = 0;

    const hoursHeader = Array.from({ length: totalHours }, (_, i) => {
      const h = openH + i;
      return `<div class="timeline-hour-tick">${String(h).padStart(2, '0')}h</div>`;
    }).join('');

    const gridLines = Array.from({ length: totalHours }, () => '<div></div>').join('');

    const rowsHtml = state.employees.map(emp => {
      const entry = getEntry(emp.id, dk);
      const mins = getEntryMinutes(entry);
      totalDayMin += mins;

      let trackContent = `<div class="timeline-grid-lines">${gridLines}</div>`;
      if (entry && entry.type === 'shift') {
        presentCount++;
        const brk = getBreakInterval(entry);
        (entry.segments || []).forEach(seg => {
          let s = timeToMinutes(seg.start);
          let e = timeToMinutes(seg.end);
          if (e <= s) e += 1440;

          // Couverture par heure (en déduisant la pause si son heure de début est définie)
          const workedParts = [];
          if (brk && brk.start < e && brk.end > s) {
            if (brk.start > s) workedParts.push([s, brk.start]);
            if (brk.end < e) workedParts.push([brk.end, e]);
          } else {
            workedParts.push([s, e]);
          }
          for (let i = 0; i < totalHours; i++) {
            const hStart = (openH + i) * 60;
            const hEnd = hStart + 60;
            if (workedParts.some(([ws, we]) => ws < hEnd && we > hStart)) coverage[i]++;
          }

          const clampedStart = Math.max(openH * 60, s);
          const clampedEnd = Math.min(closeH * 60, e);
          if (clampedEnd > clampedStart) {
            const leftPct = ((clampedStart - openH * 60) / totalRangeMin) * 100;
            const widthPct = ((clampedEnd - clampedStart) / totalRangeMin) * 100;
            trackContent += `<div class="timeline-bar" style="left:${leftPct}%;width:${widthPct}%;background:${esc(entry.color || '#2563eb')}" title="${esc(entry.label)} : ${esc(seg.start)}–${esc(seg.end)}${brk ? ' · pause ' + esc(brk.startStr) + '–' + esc(brk.endStr) : ''}${entry.note ? ' (' + esc(entry.note) + ')' : ''}">
              <span>${esc(seg.start)}–${esc(seg.end)}</span>
              <span style="opacity:.85;font-weight:500;">${esc(entry.label || '')}</span>
            </div>`;
          }
        });

        // Pause hachurée sur la frise
        if (brk) {
          const bStart = Math.max(openH * 60, brk.start);
          const bEnd = Math.min(closeH * 60, brk.end);
          if (bEnd > bStart) {
            const bLeft = ((bStart - openH * 60) / totalRangeMin) * 100;
            const bWidth = ((bEnd - bStart) / totalRangeMin) * 100;
            const showLabel = bWidth >= 5.5;
            trackContent += `<div class="timeline-break" style="left:${bLeft}%;width:${bWidth}%" title="Pause : ${esc(brk.startStr)}–${esc(brk.endStr)} (${brk.duration} min)">
              ${showLabel ? '<span>Pause</span>' : ''}
            </div>`;
          }
        }
      } else if (entry && entry.type === 'absence') {
        const bg = hexToRgba(entry.color || '#64748b', 0.14);
        trackContent += `<div class="timeline-abs-chip" style="--shift-color:${esc(entry.color || '#64748b')};--shift-bg:${bg}">
          ${esc(entry.label)} (${esc(entry.absenceCode || 'ABS')})${entry.note ? ' · ' + esc(entry.note) : ''}
        </div>`;
      }

      return `<div class="timeline-row">
        <div class="timeline-name">
          <div class="avatar" style="width:26px;height:26px;font-size:10.5px;background:${esc(emp.color)}">${esc(getInitials(emp.name))}</div>
          <span style="font-weight:600;font-size:13px;">${esc(emp.name)}</span>
        </div>
        <div class="timeline-track" data-emp-id="${esc(emp.id)}" data-date="${dk}">${trackContent}</div>
        <div class="timeline-dur">${mins > 0 ? formatMinutes(mins) : '—'}</div>
      </div>`;
    }).join('');

    const maxCov = Math.max(1, ...coverage);
    const minStaff = Number(state.settings.minStaffPerDay) || 0;
    const coverageHtml = coverage.map(c => {
      const hPct = c === 0 ? 0 : Math.max(18, (c / maxCov) * 72);
      const cls = c === 0 ? 'zero' : (c >= minStaff ? 'strong' : '');
      return `<div class="coverage-slot">
        <div class="coverage-fill ${cls}" style="height:${hPct}%"></div>
        <span class="coverage-num">${c}</span>
      </div>`;
    }).join('');

    document.getElementById('day-summary-pill').textContent = `${presentCount} présent${presentCount > 1 ? 's' : ''} · ${formatMinutes(totalDayMin)}`;

    const container = document.getElementById('day-timeline-container');
    container.innerHTML = `<div class="timeline-grid">
      <div class="timeline-row timeline-head">
        <div class="timeline-name">Employé</div>
        <div class="timeline-hours-header">${hoursHeader}</div>
        <div class="timeline-dur" style="background:transparent;">Durée</div>
      </div>
      ${rowsHtml}
      <div class="timeline-row coverage-row">
        <div class="timeline-name" style="font-size:12px;font-weight:700;color:var(--text-secondary);">Couverture / h</div>
        <div class="coverage-bars">${coverageHtml}</div>
        <div class="timeline-dur">${formatMinutes(totalDayMin)}</div>
      </div>
    </div>`;

    container.querySelectorAll('.timeline-track').forEach(track => {
      track.addEventListener('click', () => openShiftModal(track.dataset.empId, track.dataset.date));
    });
  }

  // ==================== RENDU VUE MOIS ====================
  function renderMonthView() {
    const { year, month } = currentMonth;
    const first = new Date(year, month, 1, 12, 0, 0);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    document.getElementById('month-label').textContent = first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

    const dates = Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1, 12, 0, 0));

    const thead = document.getElementById('month-table-head');
    thead.innerHTML = `<tr>
      <th class="col-emp">Employé</th>
      ${dates.map(d => {
        const isW = d.getDay() === 0 || d.getDay() === 6;
        const letter = d.toLocaleDateString('fr-FR', { weekday: 'narrow' }).toUpperCase();
        return `<th class="${isW ? 'is-weekend' : ''}"><div>${letter}</div><div>${d.getDate()}</div></th>`;
      }).join('')}
      <th class="col-tot">Total</th>
    </tr>`;

    const tbody = document.getElementById('month-table-body');
    tbody.innerHTML = state.employees.map(emp => {
      let monthMin = 0;
      const cells = dates.map(d => {
        const dk = formatDateKey(d);
        const isW = d.getDay() === 0 || d.getDay() === 6;
        const entry = getEntry(emp.id, dk);
        let badge = '';
        if (entry) {
          const mins = getEntryMinutes(entry);
          monthMin += mins;
          const color = entry.color || '#2563eb';
          const bg = hexToRgba(color, 0.16);
          const textCol = darkenHex(color, 0.72);
          const label = entry.type === 'shift'
            ? (mins > 0 ? Math.round(mins / 60) + 'h' : '·')
            : (entry.absenceCode || 'A');
          badge = `<span class="month-badge" style="background:${bg};color:${textCol}" title="${esc(entry.label)}">${esc(label)}</span>`;
        }
        return `<td class="month-cell ${isW ? 'is-weekend' : ''}" data-emp-id="${esc(emp.id)}" data-date="${dk}">${badge}</td>`;
      }).join('');

      return `<tr>
        <td class="col-emp">
          <div style="display:flex;align-items:center;gap:7px;">
            <span style="width:9px;height:9px;border-radius:50%;background:${esc(emp.color)};flex-shrink:0;"></span>
            <span>${esc(emp.name)}</span>
          </div>
        </td>
        ${cells}
        <td class="col-tot">${formatMinutes(monthMin)}</td>
      </tr>`;
    }).join('');

    tbody.querySelectorAll('.month-cell').forEach(cell => {
      cell.addEventListener('click', () => openShiftModal(cell.dataset.empId, cell.dataset.date));
    });
  }

  // ==================== RENDU VUE ÉQUIPE ====================
  function renderTeamView() {
    document.getElementById('team-count-badge').textContent = state.employees.length;
    const weekDates = getWeekDates(currentWeekStart);
    const analysis = analyzeWeek(weekDates);

    const grid = document.getElementById('team-grid');
    grid.innerHTML = state.employees.map(emp => {
      const weekMin = analysis.empMinutes[emp.id] || 0;
      const contactHtml = [
        emp.phone ? `<span>Tél. : ${esc(emp.phone)}</span>` : '',
        emp.email ? `<span>Email : ${esc(emp.email)}</span>` : ''
      ].filter(Boolean).join('') || '<span style="color:var(--text-muted);">Coordonnées non renseignées</span>';

      return `<div class="employee-card">
        <div class="employee-card-top">
          <div class="avatar" style="background:${esc(emp.color)}">${esc(getInitials(emp.name))}</div>
          <div style="min-width:0;">
            <div class="employee-card-name">${esc(emp.name)}</div>
            <div class="employee-card-role">${esc(emp.role || 'Poste non précisé')}</div>
          </div>
        </div>
        <div class="employee-card-stats">
          <div class="stat-box">
            <span>Contrat hebdo</span>
            <strong>${esc(emp.contractHours)}h</strong>
          </div>
          <div class="stat-box">
            <span>Semaine S${getISOWeek(currentWeekStart)}</span>
            <strong>${formatMinutes(weekMin)}</strong>
          </div>
        </div>
        <div class="employee-card-contact">${contactHtml}</div>
        <div class="employee-card-footer">
          <button class="btn btn-secondary btn-sm" type="button" data-edit-emp="${esc(emp.id)}">Modifier</button>
        </div>
      </div>`;
    }).join('');

    grid.querySelectorAll('[data-edit-emp]').forEach(btn => {
      btn.addEventListener('click', () => openEmployeeModal(btn.dataset.editEmp));
    });
  }

  // ==================== RENDU VUE RÉGLAGES ====================
  function renderCompanySwitcher() {
    COMPANY_IDS.forEach((cid, idx) => {
      const comp = store.companies[cid];
      const nameEl = document.getElementById(`company-name-${idx + 1}`);
      if (nameEl && comp) nameEl.textContent = comp.settings.establishmentName;
    });

    document.querySelectorAll('.company-btn').forEach(btn => {
      const isActive = btn.dataset.companyId === store.activeCompanyId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    const accent = COMPANY_ACCENTS[store.activeCompanyId] || '#2563eb';
    const mark = document.getElementById('brand-mark');
    if (mark) mark.classList.toggle('is-company-2', store.activeCompanyId === 'company-2');

    const homeDot = document.getElementById('home-company-dot');
    if (homeDot) homeDot.style.background = accent;

    const empCount = state.employees.length;
    const metaEl = document.getElementById('home-company-meta');
    if (metaEl) metaEl.textContent = `${empCount} employé${empCount > 1 ? 's' : ''}`;

    const settingsTitle = document.getElementById('settings-company-title');
    if (settingsTitle) settingsTitle.textContent = `Paramètres — ${state.settings.establishmentName}`;

    document.title = `${state.settings.establishmentName} — Planning Équipe`;
  }

  function switchCompany(companyId) {
    if (!COMPANY_IDS.includes(companyId) || companyId === store.activeCompanyId) return;

    store.activeCompanyId = companyId;
    syncActiveCompanyRefs();

    activePaint = null;
    dragSource = null;
    employeeFilter = '';
    const filterInput = document.getElementById('employee-filter');
    if (filterInput) filterInput.value = '';
    document.querySelectorAll('.modal-backdrop').forEach(b => { b.hidden = true; });
    const alertsPanel = document.getElementById('alerts-panel');
    if (alertsPanel) alertsPanel.hidden = true;

    saveState(false);
    updateUndoRedoButtons();
    renderCurrentView();
    showToast(`Basculé vers « ${state.settings.establishmentName} »`, 'success');
  }

  function renderSettingsView() {
    document.getElementById('setting-name').value = state.settings.establishmentName;
    document.getElementById('setting-open-hour').value = state.settings.openHour;
    document.getElementById('setting-close-hour').value = state.settings.closeHour;
    document.getElementById('setting-min-staff').value = state.settings.minStaffPerDay;
    document.getElementById('setting-min-rest').value = state.settings.minRestHours;
    document.getElementById('setting-max-week').value = state.settings.maxWeeklyHours;
    document.getElementById('setting-max-day').value = state.settings.maxDailyHours;

    const list = document.getElementById('templates-list');
    list.innerHTML = state.templates.map(tpl => {
      const brkMeta = tpl.breakMinutes
        ? ` · pause ${tpl.breakStart ? `${tpl.breakStart} (` : ''}${tpl.breakMinutes}m${tpl.breakStart ? ')' : ''}`
        : '';
      const meta = tpl.type === 'shift'
        ? `${tpl.segments.map(s => `${s.start}–${s.end}`).join(' / ')}${brkMeta} (${formatMinutes(getEntryMinutes(tpl))})`
        : `Absence · Code ${tpl.absenceCode || 'ABS'}${tpl.hours ? ` · ${tpl.hours}h comptées` : ''}`;
      return `<div class="template-row">
        <div class="template-row-left">
          <div class="template-swatch" style="background:${esc(tpl.color)}"></div>
          <div>
            <div class="template-name">${esc(tpl.label)}</div>
            <div class="template-meta">${esc(meta)}</div>
          </div>
        </div>
        <button class="btn btn-secondary btn-sm" type="button" data-edit-tpl="${esc(tpl.id)}">Modifier</button>
      </div>`;
    }).join('');

    list.querySelectorAll('[data-edit-tpl]').forEach(btn => {
      btn.addEventListener('click', () => openTemplateModal(btn.dataset.editTpl));
    });

    const totalEntries = Object.keys(state.entries).length;
    const rawSize = (localStorage.getItem(STORAGE_KEY) || '').length;
    const kb = (rawSize / 1024).toFixed(1);
    document.getElementById('storage-info').innerHTML = `
      <div class="storage-chip">Entreprise active : <strong>${esc(state.settings.establishmentName)}</strong></div>
      <div class="storage-chip">Employés (active) : <strong>${state.employees.length}</strong></div>
      <div class="storage-chip">Jours planifiés enregistrés : <strong>${totalEntries}</strong></div>
      <div class="storage-chip">Taille totale (2 entreprises) : <strong>${kb} Ko</strong></div>
    `;
  }

  function renderCurrentView() {
    document.getElementById('team-count-badge').textContent = state.employees.length;
    document.getElementById('establishment-name-display').textContent = state.settings.establishmentName;
    renderCompanySwitcher();

    if (currentView === 'week') renderWeekView();
    else if (currentView === 'day') renderDayView();
    else if (currentView === 'month') renderMonthView();
    else if (currentView === 'team') renderTeamView();
    else if (currentView === 'settings') renderSettingsView();
  }

  function switchView(view) {
    currentView = view;
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    document.querySelectorAll('.view').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${view}`);
    });
    renderCurrentView();
  }

  // ==================== MODALE CRÉNEAU ====================
  function openShiftModal(empId, dateKey) {
    const emp = state.employees.find(e => e.id === empId);
    if (!emp) return;
    const d = parseDateKey(dateKey);
    const existing = getEntry(empId, dateKey);

    shiftModalCtx = {
      empId,
      dateKey,
      entryType: existing ? existing.type : 'shift'
    };

    document.getElementById('shift-modal-title').textContent = existing ? `Modifier — ${emp.name}` : `Planifier — ${emp.name}`;
    document.getElementById('shift-modal-subtitle').textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    document.getElementById('btn-delete-shift').hidden = !existing;
    document.getElementById('shift-apply-week').checked = false;

    // Swatches
    const swatchBox = document.getElementById('shift-color-swatches');
    swatchBox.innerHTML = COLOR_SWATCHES.map(c =>
      `<button type="button" class="swatch-btn" style="background:${c}" data-swatch="${c}" title="${c}"></button>`
    ).join('');
    swatchBox.querySelectorAll('[data-swatch]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('shift-color').value = btn.dataset.swatch;
      });
    });

    // Modèles rapides
    const tplGrid = document.getElementById('modal-quick-templates');
    tplGrid.innerHTML = state.templates.map(tpl =>
      `<button type="button" class="quick-tpl-btn" data-quick-tpl="${esc(tpl.id)}">
        <span class="chip-dot" style="background:${esc(tpl.color)}"></span>
        ${esc(tpl.label)}
      </button>`
    ).join('');
    tplGrid.querySelectorAll('[data-quick-tpl]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tpl = state.templates.find(t => t.id === btn.dataset.quickTpl);
        if (tpl) applyTemplateToModal(tpl);
      });
    });

    if (existing && existing.type === 'absence') {
      setModalEntryType('absence');
      document.getElementById('absence-type').value = existing.absenceCode || 'OFF';
      document.getElementById('absence-color').value = existing.color || '#64748b';
      document.getElementById('absence-hours').value = existing.hours || 0;
      document.getElementById('shift-note').value = existing.note || '';
    } else if (existing && existing.type === 'shift') {
      setModalEntryType('shift');
      fillShiftFields(existing);
      document.getElementById('shift-note').value = existing.note || '';
    } else {
      setModalEntryType('shift');
      const defTpl = state.templates.find(t => t.id === 'tpl-journee') || state.templates.find(t => t.type === 'shift');
      if (defTpl) fillShiftFields(defTpl);
      document.getElementById('shift-note').value = '';
    }

    updateShiftDurationPreview();
    document.getElementById('shift-modal').hidden = false;
  }

  function fillShiftFields(obj) {
    document.getElementById('shift-label').value = obj.label || '';
    document.getElementById('shift-color').value = obj.color || '#2563eb';
    const segs = obj.segments || [{ start: '09:00', end: '17:00' }];
    document.getElementById('shift-start-1').value = segs[0]?.start || '09:00';
    document.getElementById('shift-end-1').value = segs[0]?.end || '17:00';
    document.getElementById('shift-break-start').value = obj.breakStart || '';
    document.getElementById('shift-break').value = Number(obj.breakMinutes) || 0;
    const isSplit = segs.length > 1;
    document.getElementById('shift-split-toggle').checked = isSplit;
    document.getElementById('shift-seg2-row').hidden = !isSplit;
    if (isSplit) {
      document.getElementById('shift-start-2').value = segs[1].start || '16:00';
      document.getElementById('shift-end-2').value = segs[1].end || '20:00';
    }
  }

  function applyTemplateToModal(tpl) {
    if (tpl.type === 'absence') {
      setModalEntryType('absence');
      document.getElementById('absence-type').value = tpl.absenceCode || 'OFF';
      document.getElementById('absence-color').value = tpl.color || '#64748b';
      document.getElementById('absence-hours').value = tpl.hours || 0;
    } else {
      setModalEntryType('shift');
      fillShiftFields(tpl);
    }
    updateShiftDurationPreview();
  }

  function setModalEntryType(type) {
    shiftModalCtx.entryType = type;
    document.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.entryType === type));
    document.getElementById('shift-fields').hidden = type !== 'shift';
    document.getElementById('absence-fields').hidden = type !== 'absence';
  }

  function readShiftFromModal() {
    const note = document.getElementById('shift-note').value.trim();
    if (shiftModalCtx.entryType === 'absence') {
      const code = document.getElementById('absence-type').value;
      const meta = ABSENCE_META[code] || { label: 'Absence', color: '#64748b' };
      return {
        type: 'absence',
        label: meta.label,
        color: document.getElementById('absence-color').value || meta.color,
        absenceCode: code,
        hours: Math.max(0, Number(document.getElementById('absence-hours').value) || 0),
        note
      };
    }

    const segments = [
      {
        start: document.getElementById('shift-start-1').value || '09:00',
        end: document.getElementById('shift-end-1').value || '17:00'
      }
    ];
    if (document.getElementById('shift-split-toggle').checked) {
      segments.push({
        start: document.getElementById('shift-start-2').value || '16:00',
        end: document.getElementById('shift-end-2').value || '20:00'
      });
    }
    return {
      type: 'shift',
      label: document.getElementById('shift-label').value.trim() || 'Créneau',
      color: document.getElementById('shift-color').value || '#2563eb',
      segments,
      breakStart: document.getElementById('shift-break-start').value || '',
      breakMinutes: Math.max(0, Number(document.getElementById('shift-break').value) || 0),
      note
    };
  }

  function updateShiftDurationPreview() {
    if (!shiftModalCtx || shiftModalCtx.entryType !== 'shift') return;
    const entry = readShiftFromModal();
    const mins = getEntryMinutes(entry);
    const brk = getBreakInterval(entry);
    let extra = '';
    if (brk) {
      const outside = !isBreakInsideSegments(entry, brk);
      extra = ` · Pause : ${esc(brk.startStr)}–${esc(brk.endStr)} (${brk.duration} min)`;
      if (outside) {
        extra += `<span class="duration-preview-warn">⚠ hors créneau</span>`;
      }
    }
    document.getElementById('shift-duration-preview').innerHTML = `Temps effectif : <strong>${formatMinutes(mins)}</strong>${extra}`;
  }

  function saveShiftFromModal() {
    if (!shiftModalCtx) return;
    const entry = readShiftFromModal();
    const applyWeek = document.getElementById('shift-apply-week').checked;

    pushHistory();
    if (applyWeek) {
      const targetMonday = getMonday(parseDateKey(shiftModalCtx.dateKey));
      for (let i = 0; i < 5; i++) {
        const dk = formatDateKey(addDays(targetMonday, i));
        setEntryDirect(shiftModalCtx.empId, dk, clone(entry));
      }
      showToast('Appliqué du lundi au vendredi', 'success');
    } else {
      setEntryDirect(shiftModalCtx.empId, shiftModalCtx.dateKey, entry);
      showToast('Créneau enregistré', 'success');
    }
    saveState();
    closeModal('shift-modal');
    renderCurrentView();
  }

  function deleteShiftFromModal() {
    if (!shiftModalCtx) return;
    pushHistory();
    setEntryDirect(shiftModalCtx.empId, shiftModalCtx.dateKey, null);
    saveState();
    closeModal('shift-modal');
    renderCurrentView();
    showToast('Créneau supprimé');
  }

  // ==================== MODALE EMPLOYÉ ====================
  function openEmployeeModal(empId = null) {
    editingEmployeeId = empId;
    const emp = empId ? state.employees.find(e => e.id === empId) : null;
    document.getElementById('employee-modal-title').textContent = emp ? `Modifier ${emp.name}` : 'Nouvel employé';
    document.getElementById('btn-delete-employee').hidden = !emp || state.employees.length <= 1;

    document.getElementById('emp-name').value = emp ? emp.name : '';
    document.getElementById('emp-role').value = emp ? (emp.role || '') : 'Équipier polyvalent';
    document.getElementById('emp-contract').value = emp ? emp.contractHours : 35;
    document.getElementById('emp-color').value = emp ? emp.color : COLOR_SWATCHES[state.employees.length % COLOR_SWATCHES.length];
    document.getElementById('emp-phone').value = emp ? (emp.phone || '') : '';
    document.getElementById('emp-email').value = emp ? (emp.email || '') : '';

    document.getElementById('employee-modal').hidden = false;
  }

  function saveEmployeeFromModal() {
    const name = document.getElementById('emp-name').value.trim();
    if (!name) {
      showToast('Le nom de l\'employé est requis', 'error');
      return;
    }
    const payload = {
      name,
      role: document.getElementById('emp-role').value.trim(),
      contractHours: Math.max(1, Number(document.getElementById('emp-contract').value) || 35),
      color: document.getElementById('emp-color').value || '#2563eb',
      phone: document.getElementById('emp-phone').value.trim(),
      email: document.getElementById('emp-email').value.trim()
    };

    if (editingEmployeeId) {
      const idx = state.employees.findIndex(e => e.id === editingEmployeeId);
      if (idx !== -1) state.employees[idx] = { ...state.employees[idx], ...payload };
      showToast('Employé mis à jour', 'success');
    } else {
      state.employees.push({ id: uid('emp'), ...payload });
      showToast(`${name} ajouté(e) à l'équipe`, 'success');
    }
    saveState();
    closeModal('employee-modal');
    renderCurrentView();
  }

  function deleteEmployeeFromModal() {
    if (!editingEmployeeId) return;
    const emp = state.employees.find(e => e.id === editingEmployeeId);
    if (!emp) return;
    if (!confirm(`Supprimer ${emp.name} et son planning enregistré ?`)) return;

    pushHistory();
    state.employees = state.employees.filter(e => e.id !== editingEmployeeId);
    Object.keys(state.entries).forEach(key => {
      if (key.startsWith(`${editingEmployeeId}__`)) delete state.entries[key];
    });
    saveState();
    closeModal('employee-modal');
    renderCurrentView();
    showToast(`${emp.name} supprimé(e)`);
  }

  // ==================== MODALE MODÈLE ====================
  function openTemplateModal(tplId = null) {
    editingTemplateId = tplId;
    const tpl = tplId ? state.templates.find(t => t.id === tplId) : null;
    document.getElementById('template-modal-title').textContent = tpl ? `Modifier "${tpl.label}"` : 'Nouveau modèle';
    document.getElementById('btn-delete-template').hidden = !tpl || state.templates.length <= 1;

    document.getElementById('tpl-label').value = tpl ? tpl.label : '';
    document.getElementById('tpl-color').value = tpl ? tpl.color : '#2563eb';
    document.getElementById('tpl-type').value = tpl ? tpl.type : 'shift';
    toggleTemplateTypeFields();

    if (tpl && tpl.type === 'absence') {
      document.getElementById('tpl-abs-code').value = tpl.absenceCode || 'ABS';
      document.getElementById('tpl-abs-hours').value = tpl.hours || 0;
    } else {
      const segs = tpl?.segments || [{ start: '08:00', end: '15:00' }];
      document.getElementById('tpl-start-1').value = segs[0]?.start || '08:00';
      document.getElementById('tpl-end-1').value = segs[0]?.end || '15:00';
      document.getElementById('tpl-break-start').value = tpl?.breakStart || '';
      document.getElementById('tpl-break').value = tpl?.breakMinutes || 0;
      const split = segs.length > 1;
      document.getElementById('tpl-split-toggle').checked = split;
      document.getElementById('tpl-seg2-row').hidden = !split;
      if (split) {
        document.getElementById('tpl-start-2').value = segs[1].start || '16:00';
        document.getElementById('tpl-end-2').value = segs[1].end || '20:00';
      }
    }

    document.getElementById('template-modal').hidden = false;
  }

  function toggleTemplateTypeFields() {
    const isShift = document.getElementById('tpl-type').value === 'shift';
    document.getElementById('tpl-shift-fields').hidden = !isShift;
    document.getElementById('tpl-absence-fields').hidden = isShift;
  }

  function saveTemplateFromModal() {
    const label = document.getElementById('tpl-label').value.trim();
    if (!label) {
      showToast('Le nom du modèle est requis', 'error');
      return;
    }
    const type = document.getElementById('tpl-type').value;
    const color = document.getElementById('tpl-color').value || '#2563eb';
    let tplData;
    if (type === 'absence') {
      tplData = {
        type: 'absence',
        label,
        color,
        absenceCode: (document.getElementById('tpl-abs-code').value.trim() || label.slice(0, 3)).toUpperCase(),
        hours: Math.max(0, Number(document.getElementById('tpl-abs-hours').value) || 0)
      };
    } else {
      const segments = [{
        start: document.getElementById('tpl-start-1').value || '08:00',
        end: document.getElementById('tpl-end-1').value || '15:00'
      }];
      if (document.getElementById('tpl-split-toggle').checked) {
        segments.push({
          start: document.getElementById('tpl-start-2').value || '16:00',
          end: document.getElementById('tpl-end-2').value || '20:00'
        });
      }
      tplData = {
        type: 'shift',
        label,
        color,
        segments,
        breakStart: document.getElementById('tpl-break-start').value || '',
        breakMinutes: Math.max(0, Number(document.getElementById('tpl-break').value) || 0)
      };
    }

    if (editingTemplateId) {
      const idx = state.templates.findIndex(t => t.id === editingTemplateId);
      if (idx !== -1) state.templates[idx] = { id: editingTemplateId, ...tplData };
      showToast('Modèle mis à jour', 'success');
    } else {
      state.templates.push({ id: uid('tpl'), ...tplData });
      showToast('Nouveau modèle créé', 'success');
    }
    saveState();
    closeModal('template-modal');
    renderCurrentView();
  }

  function deleteTemplateFromModal() {
    if (!editingTemplateId) return;
    if (activePaint === editingTemplateId) activePaint = null;
    state.templates = state.templates.filter(t => t.id !== editingTemplateId);
    saveState();
    closeModal('template-modal');
    renderCurrentView();
    showToast('Modèle supprimé');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  // ==================== EXPORT / IMPORT ====================
  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportJSON() {
    const dateStamp = formatDateKey(new Date());
    downloadFile(
      JSON.stringify(store, null, 2),
      `sauvegarde-planning-${dateStamp}.json`,
      'application/json;charset=utf-8'
    );
    showToast('Sauvegarde JSON téléchargée (2 entreprises)', 'success');
  }

  function handleImportJSON(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        // Format v2 multi-entreprises
        if (parsed && parsed.companies && typeof parsed.companies === 'object' && !Array.isArray(parsed.companies)) {
          const c1 = parsed.companies['company-1'];
          const c2 = parsed.companies['company-2'];
          if (!isValidCompanyState(c1) || !isValidCompanyState(c2)) {
            throw new Error('Format invalide');
          }
          store = {
            version: 2,
            activeCompanyId: COMPANY_IDS.includes(parsed.activeCompanyId) ? parsed.activeCompanyId : 'company-1',
            demoDismissed: Boolean(parsed.demoDismissed),
            companies: {
              'company-1': normalizeCompanyState('company-1', c1),
              'company-2': normalizeCompanyState('company-2', c2)
            },
            lastSavedAt: new Date().toISOString()
          };
          historyByCompany = {
            'company-1': { past: [], future: [] },
            'company-2': { past: [], future: [] }
          };
          syncActiveCompanyRefs();
          updateUndoRedoButtons();
          saveState();
          renderCurrentView();
          showToast('Sauvegarde des 2 entreprises importée', 'success');
          return;
        }
        // Format v1 mono-entreprise (importé dans l'entreprise active)
        if (!isValidCompanyState(parsed)) {
          throw new Error('Format invalide');
        }
        pushHistory();
        state = normalizeCompanyState(store.activeCompanyId, parsed);
        store.companies[store.activeCompanyId] = state;
        saveState();
        renderCurrentView();
        showToast(`Sauvegarde importée dans « ${state.settings.establishmentName} »`, 'success');
      } catch (e) {
        showToast('Fichier JSON invalide ou corrompu', 'error');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function csvCell(val) {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  }

  function exportWeekCSV() {
    const weekDates = getWeekDates(currentWeekStart);
    const header = ['Employé', 'Poste', 'Contrat (h)', ...weekDates.map(d => d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' })), 'Total semaine (h)'];
    const rows = [header.map(csvCell).join(';')];

    state.employees.forEach(emp => {
      let totalMin = 0;
      const dayCols = weekDates.map(d => {
        const entry = getEntry(emp.id, formatDateKey(d));
        if (!entry) return '';
        totalMin += getEntryMinutes(entry);
        if (entry.type === 'absence') {
          return `${entry.label} (${entry.absenceCode || 'ABS'})${entry.note ? ' - ' + entry.note : ''}`;
        }
        const segTxt = (entry.segments || []).map(s => `${s.start}-${s.end}`).join(' / ');
        const brk = getBreakInterval(entry);
        const brkTxt = brk
          ? ` (pause ${brk.startStr}-${brk.endStr}, ${brk.duration}m)`
          : (entry.breakMinutes ? ` (pause ${entry.breakMinutes}m)` : '');
        return `${entry.label} ${segTxt}${brkTxt}${entry.note ? ' - ' + entry.note : ''}`;
      });
      rows.push([
        emp.name,
        emp.role || '',
        String(emp.contractHours).replace('.', ','),
        ...dayCols,
        (totalMin / 60).toFixed(2).replace('.', ',')
      ].map(csvCell).join(';'));
    });

    const csv = '\uFEFF' + rows.join('\r\n');
    const compSlug = slugify(state.settings.establishmentName);
    downloadFile(csv, `planning-${compSlug}-semaine-${getISOWeek(currentWeekStart)}-${currentWeekStart.getFullYear()}.csv`, 'text/csv;charset=utf-8');
    showToast('Export CSV téléchargé (ouvrable dans Excel)', 'success');
  }

  function exportMonthCSV() {
    const { year, month } = currentMonth;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const dates = Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1, 12, 0, 0));
    const header = ['Employé', ...dates.map(d => `${d.getDate()}/${month + 1}`), 'Total mois (h)'];
    const rows = [header.map(csvCell).join(';')];

    state.employees.forEach(emp => {
      let totalMin = 0;
      const dayCols = dates.map(d => {
        const entry = getEntry(emp.id, formatDateKey(d));
        if (!entry) return '';
        const mins = getEntryMinutes(entry);
        totalMin += mins;
        if (entry.type === 'absence') return entry.absenceCode || entry.label;
        return (entry.segments || []).map(s => `${s.start}-${s.end}`).join('/');
      });
      rows.push([emp.name, ...dayCols, (totalMin / 60).toFixed(2).replace('.', ',')].map(csvCell).join(';'));
    });

    const csv = '\uFEFF' + rows.join('\r\n');
    const compSlug = slugify(state.settings.establishmentName);
    downloadFile(csv, `planning-${compSlug}-mois-${year}-${String(month + 1).padStart(2, '0')}.csv`, 'text/csv;charset=utf-8');
    showToast('Export mensuel CSV téléchargé', 'success');
  }

  // ==================== ACTIONS SEMAINE ====================
  function clearWeek(weekStart, silent = false) {
    pushHistory();
    getWeekDates(weekStart).forEach(d => {
      const dk = formatDateKey(d);
      state.employees.forEach(emp => setEntryDirect(emp.id, dk, null));
    });
    saveState();
    renderCurrentView();
    if (!silent) showToast('Semaine effacée');
  }

  function copyPreviousWeek() {
    const prevStart = addDays(currentWeekStart, -7);
    const prevDates = getWeekDates(prevStart).map(formatDateKey);
    const curDates = getWeekDates(currentWeekStart).map(formatDateKey);

    let copied = 0;
    pushHistory();
    state.employees.forEach(emp => {
      prevDates.forEach((pdk, i) => {
        const entry = getEntry(emp.id, pdk);
        if (entry) {
          setEntryDirect(emp.id, curDates[i], clone(entry));
          copied++;
        } else {
          setEntryDirect(emp.id, curDates[i], null);
        }
      });
    });

    if (copied === 0) {
      historyPast.pop();
      updateUndoRedoButtons();
      showToast('Aucun créneau trouvé sur la semaine précédente', 'error');
      return;
    }

    saveState();
    renderCurrentView();
    showToast(`${copied} créneau(x) copié(s) depuis la semaine précédente`, 'success');
  }

  // ==================== INITIALISATION DES ÉVÉNEMENTS ====================
  function bindEvents() {
    // Sélecteur d'entreprise (en haut à gauche)
    document.querySelectorAll('.company-btn').forEach(btn => {
      btn.addEventListener('click', () => switchCompany(btn.dataset.companyId));
    });
    const renameBtn = document.getElementById('btn-rename-company');
    if (renameBtn) {
      renameBtn.addEventListener('click', () => {
        switchView('settings');
        setTimeout(() => document.getElementById('setting-name')?.focus(), 40);
      });
    }

    // Navigation onglets
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Annuler / Rétablir
    document.getElementById('btn-undo').addEventListener('click', undo);
    document.getElementById('btn-redo').addEventListener('click', redo);

    // Dropdown Données
    const dropdown = document.querySelector('.dropdown');
    document.getElementById('btn-export-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('open');
    });
    document.addEventListener('click', () => dropdown.classList.remove('open'));

    const fileInput = document.getElementById('import-file-input');
    document.getElementById('action-export-json').addEventListener('click', exportJSON);
    document.getElementById('action-import-json').addEventListener('click', () => fileInput.click());
    document.getElementById('action-export-csv').addEventListener('click', exportWeekCSV);
    document.getElementById('action-print').addEventListener('click', () => {
      if (currentView !== 'week') switchView('week');
      setTimeout(() => window.print(), 80);
    });
    fileInput.addEventListener('change', (e) => {
      handleImportJSON(e.target.files[0]);
      e.target.value = '';
    });

    // Bandeau démo
    const demoBanner = document.getElementById('demo-banner');
    const firstCompany = store.companies['company-1'];
    if (firstCompany && firstCompany.isDemoLoaded && !store.demoDismissed) {
      demoBanner.hidden = false;
    }
    document.getElementById('btn-dismiss-demo').addEventListener('click', () => {
      store.demoDismissed = true;
      state.demoDismissed = true;
      demoBanner.hidden = true;
      saveState(false);
    });
    document.getElementById('btn-clear-demo').addEventListener('click', () => {
      clearWeek(currentWeekStart, true);
      store.demoDismissed = true;
      state.demoDismissed = true;
      state.isDemoLoaded = false;
      demoBanner.hidden = true;
      saveState();
      showToast('Planning vierge prêt !', 'success');
    });

    // Vue Semaine
    document.getElementById('week-prev').addEventListener('click', () => {
      currentWeekStart = addDays(currentWeekStart, -7);
      renderWeekView();
    });
    document.getElementById('week-next').addEventListener('click', () => {
      currentWeekStart = addDays(currentWeekStart, 7);
      renderWeekView();
    });
    document.getElementById('week-today').addEventListener('click', () => {
      currentWeekStart = getMonday(new Date());
      renderWeekView();
    });
    document.getElementById('week-date-picker').addEventListener('change', (e) => {
      if (e.target.value) {
        currentWeekStart = getMonday(parseDateKey(e.target.value));
        renderWeekView();
      }
    });
    document.getElementById('employee-filter').addEventListener('input', (e) => {
      employeeFilter = e.target.value;
      renderWeekView();
    });
    document.getElementById('btn-copy-prev-week').addEventListener('click', copyPreviousWeek);
    document.getElementById('btn-fill-sample').addEventListener('click', () => {
      pushHistory();
      populateSampleWeek(currentWeekStart, true);
      saveState();
      renderWeekView();
      showToast('Exemple équilibré chargé sur la semaine', 'success');
    });
    document.getElementById('btn-clear-week').addEventListener('click', () => {
      if (confirm('Effacer tous les créneaux de cette semaine ?')) {
        clearWeek(currentWeekStart);
      }
    });
    document.getElementById('btn-print-quick').addEventListener('click', () => window.print());

    // Panneau Alertes
    const alertsPanel = document.getElementById('alerts-panel');
    document.getElementById('kpi-alerts-btn').addEventListener('click', () => {
      alertsPanel.hidden = !alertsPanel.hidden;
      if (!alertsPanel.hidden) alertsPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    document.getElementById('alerts-panel-close').addEventListener('click', () => {
      alertsPanel.hidden = true;
    });

    // Vue Journée
    document.getElementById('day-prev').addEventListener('click', () => {
      currentDay = addDays(currentDay, -1);
      renderDayView();
    });
    document.getElementById('day-next').addEventListener('click', () => {
      currentDay = addDays(currentDay, 1);
      renderDayView();
    });
    document.getElementById('day-today').addEventListener('click', () => {
      currentDay = toLocalNoon(new Date());
      renderDayView();
    });
    document.getElementById('day-date-picker').addEventListener('change', (e) => {
      if (e.target.value) {
        currentDay = parseDateKey(e.target.value);
        renderDayView();
      }
    });

    // Vue Mois
    document.getElementById('month-prev').addEventListener('click', () => {
      currentMonth.month--;
      if (currentMonth.month < 0) {
        currentMonth.month = 11;
        currentMonth.year--;
      }
      renderMonthView();
    });
    document.getElementById('month-next').addEventListener('click', () => {
      currentMonth.month++;
      if (currentMonth.month > 11) {
        currentMonth.month = 0;
        currentMonth.year++;
      }
      renderMonthView();
    });
    document.getElementById('month-today').addEventListener('click', () => {
      const now = new Date();
      currentMonth = { year: now.getFullYear(), month: now.getMonth() };
      renderMonthView();
    });
    document.getElementById('btn-export-month-csv').addEventListener('click', exportMonthCSV);

    // Vue Équipe
    document.getElementById('btn-add-employee').addEventListener('click', () => openEmployeeModal(null));

    // Vue Réglages
    document.getElementById('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings.establishmentName = document.getElementById('setting-name').value.trim() || DEFAULT_COMPANY_NAMES[store.activeCompanyId] || 'Entreprise';
      state.settings.openHour = Math.max(0, Math.min(22, Number(document.getElementById('setting-open-hour').value) || 7));
      state.settings.closeHour = Math.max(state.settings.openHour + 2, Math.min(24, Number(document.getElementById('setting-close-hour').value) || 23));
      state.settings.minStaffPerDay = Math.max(0, Number(document.getElementById('setting-min-staff').value) || 0);
      state.settings.minRestHours = Math.max(0, Number(document.getElementById('setting-min-rest').value) || 0);
      state.settings.maxWeeklyHours = Math.max(1, Number(document.getElementById('setting-max-week').value) || 48);
      state.settings.maxDailyHours = Math.max(1, Number(document.getElementById('setting-max-day').value) || 10);
      saveState();
      renderCurrentView();
      showToast('Réglages enregistrés', 'success');
    });
    document.getElementById('btn-add-template').addEventListener('click', () => openTemplateModal(null));
    document.getElementById('btn-settings-export').addEventListener('click', exportJSON);
    document.getElementById('btn-settings-import').addEventListener('click', () => fileInput.click());
    document.getElementById('btn-factory-reset').addEventListener('click', () => {
      if (!confirm('Réinitialiser toutes les données des 2 entreprises (les employés par défaut seront restaurés et tous les plannings supprimés) ?')) return;
      localStorage.removeItem(STORAGE_KEY);
      historyByCompany = {
        'company-1': { past: [], future: [] },
        'company-2': { past: [], future: [] }
      };
      store = createDefaultStore();
      syncActiveCompanyRefs();
      updateUndoRedoButtons();
      saveState();
      renderCurrentView();
      showToast('Données des 2 entreprises réinitialisées');
    });

    // Fermeture modales
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });

    // Modale Créneau
    document.querySelectorAll('.seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        setModalEntryType(btn.dataset.entryType);
        updateShiftDurationPreview();
      });
    });
    document.getElementById('shift-split-toggle').addEventListener('change', (e) => {
      document.getElementById('shift-seg2-row').hidden = !e.target.checked;
      updateShiftDurationPreview();
    });
    ['shift-start-1', 'shift-end-1', 'shift-start-2', 'shift-end-2', 'shift-break-start', 'shift-break'].forEach(id => {
      document.getElementById(id).addEventListener('input', updateShiftDurationPreview);
    });
    document.getElementById('absence-type').addEventListener('change', (e) => {
      const meta = ABSENCE_META[e.target.value];
      if (meta) document.getElementById('absence-color').value = meta.color;
    });
    document.getElementById('btn-save-shift').addEventListener('click', saveShiftFromModal);
    document.getElementById('btn-delete-shift').addEventListener('click', deleteShiftFromModal);
    document.getElementById('shift-form').addEventListener('submit', (e) => {
      e.preventDefault();
      saveShiftFromModal();
    });

    // Modale Employé
    document.getElementById('btn-save-employee').addEventListener('click', saveEmployeeFromModal);
    document.getElementById('btn-delete-employee').addEventListener('click', deleteEmployeeFromModal);
    document.getElementById('employee-form').addEventListener('submit', (e) => {
      e.preventDefault();
      saveEmployeeFromModal();
    });

    // Modale Modèle
    document.getElementById('tpl-type').addEventListener('change', toggleTemplateTypeFields);
    document.getElementById('tpl-split-toggle').addEventListener('change', (e) => {
      document.getElementById('tpl-seg2-row').hidden = !e.target.checked;
    });
    document.getElementById('btn-save-template').addEventListener('click', saveTemplateFromModal);
    document.getElementById('btn-delete-template').addEventListener('click', deleteTemplateFromModal);
    document.getElementById('template-form').addEventListener('submit', (e) => {
      e.preventDefault();
      saveTemplateFromModal();
    });

    // Bouton synchronisation manuelle (Azure SWA)
    const syncBtn = document.getElementById('btn-sync-now');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => pullFromServer(true));
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && remoteSyncEnabled && !syncInFlight && !syncDirty) {
        pullFromServer(false);
      }
    });

    // Raccourcis clavier
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop').forEach(b => b.hidden = true);
        if (activePaint !== null) {
          activePaint = null;
          renderPaintBar();
        }
        return;
      }
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    });
  }

  // ==================== DÉMARRAGE ====================
  function init() {
    loadState();
    bindEvents();
    updateUndoRedoButtons();
    renderCurrentView();
    initRemoteSync();
  }

  init();
})();
