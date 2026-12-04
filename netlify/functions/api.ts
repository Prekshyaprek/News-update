import type {Config, Context} from '@netlify/functions';
import {handleApiRequest} from '../../server/apiHandler.ts';

export default async function handler(req: Request, _context: Context): Promise<Response> {
  return handleApiRequest(req);
}

export const config: Config = {
  path: '/api/*',
};
