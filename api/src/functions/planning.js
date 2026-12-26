import { app } from '@azure/functions';
import { BlobServiceClient } from '@azure/storage-blob';
import { handlePlanningRequest } from '../planningCore.js';

const CONTAINER_NAME = process.env.PLANNING_CONTAINER_NAME || 'planning-data';
const BLOB_NAME = process.env.PLANNING_BLOB_NAME || 'state.json';

function getBlobClient() {
  const connStr = process.env.STORAGE_CONNECTION_STRING;
  if (!connStr) {
    throw new Error('STORAGE_CONNECTION_STRING manquant dans la configuration Azure SWA.');
  }
  const serviceClient = BlobServiceClient.fromConnectionString(connStr);
  const containerClient = serviceClient.getContainerClient(CONTAINER_NAME);
  return { containerClient, blobClient: containerClient.getBlockBlobClient(BLOB_NAME) };
}

app.http('planning', {
  route: 'planning',
  methods: ['GET', 'PUT'],
  authLevel: 'anonymous',
  handler: (request, context) => handlePlanningRequest(request, context, { getBlobClient })
});
