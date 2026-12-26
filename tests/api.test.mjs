import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { handlePlanningRequest, isValidStore, parseClientPrincipal } from '../api/src/planningCore.js';

function encodePrincipal(userDetails, userRoles) {
  return Buffer.from(JSON.stringify({ identityProvider: 'github', userId: 'u1', userDetails, userRoles })).toString('base64');
}

function makeRequest(method, { principalHeader = null, body = null } = {}) {
  const headers = new Map();
  if (principalHeader) headers.set('x-ms-client-principal', principalHeader);
  return {
    method,
    headers: { get: (k) => headers.get(k.toLowerCase()) || null },
    text: async () => (body === null ? '' : typeof body === 'string' ? body : JSON.stringify(body))
  };
}

function createMockBlobStore() {
  let blob = null;
  let seq = 1;
  return {
    getBlobClient: () => ({
      containerClient: {
        createIfNotExists: async () => {}
      },
      blobClient: {
        exists: async () => Boolean(blob),
        download: async () => ({
          etag: blob.etag,
          metadata: blob.metadata,
          readableStreamBody: Readable.from([blob.content])
        }),
        upload: async (buf, _len, options = {}) => {
          if (options.conditions?.ifNoneMatch === '*' && blob) {
            const err = new Error('BlobAlreadyExists');
            err.statusCode = 409;
            throw err;
          }
          if (options.conditions?.ifMatch && (!blob || blob.etag !== options.conditions.ifMatch)) {
            const err = new Error('ConditionNotMet');
            err.statusCode = 412;
            throw err;
          }
          const etag = `"etag-${seq++}"`;
          blob = {
            content: Buffer.from(buf),
            etag,
            metadata: options.metadata || {}
          };
          return { etag };
        }
      }
    })
  };
}

const VALID_STORE = {
  version: 2,
  activeCompanyId: 'company-1',
  demoDismissed: true,
  companies: {
    'company-1': { settings: { establishmentName: 'Entreprise 1' }, employees: [], entries: {} },
    'company-2': { settings: { establishmentName: 'Entreprise 2' }, employees: [], entries: {} }
  }
};

describe('API /api/planning — Tests unitaires', () => {
  test('refuse les requêtes sans principal (401)', async () => {
    const res = await handlePlanningRequest(makeRequest('GET'), {}, createMockBlobStore());
    assert.equal(res.status, 401);
  });

  test('refuse les comptes GitHub sans rôle editor (403)', async () => {
    const header = encodePrincipal('intrus', ['anonymous', 'authenticated']);
    const res = await handlePlanningRequest(makeRequest('GET', { principalHeader: header }), {}, createMockBlobStore());
    assert.equal(res.status, 403);
  });

  test('cycle complet GET vide -> PUT initial -> GET -> PUT update -> PUT conflit 409', async () => {
    const deps = createMockBlobStore();
    const owner = encodePrincipal('mon-compte-gh', ['anonymous', 'authenticated', 'editor']);
    const manager = encodePrincipal('manager-gh', ['anonymous', 'authenticated', 'editor']);

    // 1. GET initial vide
    const g1 = await handlePlanningRequest(makeRequest('GET', { principalHeader: owner }), {}, deps);
    assert.equal(g1.status, 200);
    assert.equal(g1.jsonBody.exists, false);

    // 2. PUT initial (etag null -> ifNoneMatch: *)
    const p1 = await handlePlanningRequest(
      makeRequest('PUT', { principalHeader: owner, body: { data: VALID_STORE, etag: null } }),
      {},
      deps
    );
    assert.equal(p1.status, 200);
    assert.equal(p1.jsonBody.updatedBy, 'mon-compte-gh');
    const etag1 = p1.jsonBody.etag;
    assert.ok(etag1);

    // 3. GET côté manager retrouve les données
    const g2 = await handlePlanningRequest(makeRequest('GET', { principalHeader: manager }), {}, deps);
    assert.equal(g2.status, 200);
    assert.equal(g2.jsonBody.exists, true);
    assert.equal(g2.jsonBody.etag, etag1);
    assert.equal(g2.jsonBody.updatedBy, 'mon-compte-gh');

    // 4. PUT manager avec bon etag
    const updatedStore = structuredClone(VALID_STORE);
    updatedStore.companies['company-1'].settings.establishmentName = 'Bistro Centre';
    const p2 = await handlePlanningRequest(
      makeRequest('PUT', { principalHeader: manager, body: { data: updatedStore, etag: etag1 } }),
      {},
      deps
    );
    assert.equal(p2.status, 200);
    assert.notEqual(p2.jsonBody.etag, etag1);
    assert.equal(p2.jsonBody.updatedBy, 'manager-gh');

    // 5. PUT owner avec ancien etag -> 409 Conflict avec dernière version
    const conflict = await handlePlanningRequest(
      makeRequest('PUT', { principalHeader: owner, body: { data: VALID_STORE, etag: etag1 } }),
      {},
      deps
    );
    assert.equal(conflict.status, 409);
    assert.equal(conflict.jsonBody.data.companies['company-1'].settings.establishmentName, 'Bistro Centre');
    assert.equal(conflict.jsonBody.etag, p2.jsonBody.etag);
  });

  test('rejette JSON invalide et structure corrompue (400)', async () => {
    const deps = createMockBlobStore();
    const editor = encodePrincipal('owner', ['authenticated', 'editor']);

    const badJson = await handlePlanningRequest(
      makeRequest('PUT', { principalHeader: editor, body: '{not-json' }),
      {},
      deps
    );
    assert.equal(badJson.status, 400);

    const nullEntries = structuredClone(VALID_STORE);
    nullEntries.companies['company-1'].entries = null;
    const badStruct = await handlePlanningRequest(
      makeRequest('PUT', { principalHeader: editor, body: { data: nullEntries, etag: null } }),
      {},
      deps
    );
    assert.equal(badStruct.status, 400);

    assert.equal(isValidStore(nullEntries), false);
    assert.equal(isValidStore(VALID_STORE), true);
    assert.equal(parseClientPrincipal('not-base64!!!'), null);
  });
});
