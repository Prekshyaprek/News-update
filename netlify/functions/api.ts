import serverless from 'serverless-http';
import {connectLambda} from '@netlify/blobs';
import {createApiApp} from '../../server/app.ts';

const expressHandler = serverless(createApiApp());

export const handler = async (
  event: Record<string, unknown>,
  context: Record<string, unknown>,
) => {
  if (event && typeof event.blobs === 'string' && event.headers && typeof event.headers === 'object') {
    connectLambda({
      blobs: event.blobs,
      headers: event.headers as Record<string, string>,
    });
  }
  return expressHandler(event, context);
};
