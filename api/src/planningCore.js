export const MAX_PAYLOAD_BYTES = 5 * 1024 * 1024; // 5 Mo
export const REQUIRED_ROLE = 'editor';

export function parseClientPrincipal(headerValue) {
  if (!headerValue) return null;
  try {
    const decoded = Buffer.from(headerValue, 'base64').toString('utf8');
    const principal = JSON.parse(decoded);
    if (!principal || !Array.isArray(principal.userRoles)) return null;
    return principal;
  } catch {
    return null;
  }
}

export function isValidCompanyState(obj) {
  return (
    Boolean(obj) &&
    typeof obj === 'object' &&
    Array.isArray(obj.employees) &&
    Boolean(obj.entries) &&
    typeof obj.entries === 'object' &&
    !Array.isArray(obj.entries)
  );
}

export function isValidStore(store) {
  if (!store || typeof store !== 'object' || Array.isArray(store)) return false;
  if (!store.companies || typeof store.companies !== 'object' || Array.isArray(store.companies)) return false;
  return (
    isValidCompanyState(store.companies['company-1']) &&
    isValidCompanyState(store.companies['company-2'])
  );
}

async function readBlobState(blobClient) {
  const exists = await blobClient.exists();
  if (!exists) {
    return { exists: false, data: null, etag: null, updatedAt: null, updatedBy: null };
  }
  const download = await blobClient.download(0);
  const chunks = [];
  for await (const chunk of download.readableStreamBody) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const rawText = Buffer.concat(chunks).toString('utf8');
  const parsed = JSON.parse(rawText);
  return {
    exists: true,
    data: parsed,
    etag: download.etag || null,
    updatedAt: download.metadata?.updatedat || parsed?.lastSavedAt || null,
    updatedBy: download.metadata?.updatedby || null
  };
}

function requireEditor(request) {
  const header = request.headers.get('x-ms-client-principal');
  const principal = parseClientPrincipal(header);
  if (!principal) {
    return { error: { status: 401, jsonBody: { error: 'Authentification requise.' } } };
  }
  if (!principal.userRoles.includes(REQUIRED_ROLE)) {
    return { error: { status: 403, jsonBody: { error: 'Rôle editor requis.' } } };
  }
  return { principal };
}

export async function handlePlanningRequest(request, context, deps = {}) {
  const auth = requireEditor(request);
  if (auth.error) return auth.error;

  try {
    const { containerClient, blobClient } = deps.getBlobClient();

    if (request.method === 'GET') {
      const state = await readBlobState(blobClient);
      return {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
        jsonBody: state
      };
    }

    if (request.method === 'PUT') {
      const rawBody = await request.text();
      if (Buffer.byteLength(rawBody, 'utf8') > MAX_PAYLOAD_BYTES) {
        return { status: 413, jsonBody: { error: 'Données trop volumineuses (max 5 Mo).' } };
      }

      let payload;
      try {
        payload = JSON.parse(rawBody);
      } catch {
        return { status: 400, jsonBody: { error: 'Corps JSON invalide.' } };
      }

      const incomingData = payload?.data;
      const incomingEtag = typeof payload?.etag === 'string' && payload.etag ? payload.etag : null;

      if (!isValidStore(incomingData)) {
        return {
          status: 400,
          jsonBody: { error: 'Structure de données invalide (2 entreprises attendues).' }
        };
      }

      await containerClient.createIfNotExists();

      const updatedAt = new Date().toISOString();
      const updatedBy = String(auth.principal.userDetails || 'editor').slice(0, 80);
      const bodyStr = JSON.stringify({
        ...incomingData,
        version: 2,
        lastSavedAt: updatedAt
      });
      const buf = Buffer.from(bodyStr, 'utf8');
      const conditions = incomingEtag ? { ifMatch: incomingEtag } : { ifNoneMatch: '*' };

      try {
        const res = await blobClient.upload(buf, buf.length, {
          blobHTTPHeaders: { blobContentType: 'application/json; charset=utf-8' },
          metadata: {
            updatedat: updatedAt,
            updatedby: updatedBy.replace(/[^a-zA-Z0-9_.\-@ ]/g, '')
          },
          conditions
        });
        return {
          status: 200,
          headers: { 'Cache-Control': 'no-store' },
          jsonBody: {
            ok: true,
            etag: res.etag || null,
            updatedAt,
            updatedBy
          }
        };
      } catch (err) {
        const code = err?.statusCode || err?.details?.errorCode;
        if (code === 412 || code === 409 || code === 'ConditionNotMet' || code === 'BlobAlreadyExists') {
          const latest = await readBlobState(blobClient);
          return {
            status: 409,
            headers: { 'Cache-Control': 'no-store' },
            jsonBody: {
              error: 'Conflit de version : un autre utilisateur vient de modifier le planning.',
              ...latest
            }
          };
        }
        throw err;
      }
    }

    return { status: 405, jsonBody: { error: 'Méthode non autorisée.' } };
  } catch (err) {
    context?.error?.('Erreur API /api/planning:', err);
    return {
      status: 500,
      jsonBody: { error: 'Erreur interne lors de la synchronisation.' }
    };
  }
}
