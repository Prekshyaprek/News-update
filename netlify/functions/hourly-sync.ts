import type {Config} from '@netlify/functions';
import {runRssSync} from '../../server/rssService.ts';

export default async function handler(): Promise<Response> {
  const summary = await runRssSync(4500, {forceTopFifteen: true});
  console.log('Netlify hourly RSS sync complete:', summary);
  return Response.json(summary, {status: 200});
}

export const config: Config = {
  schedule: '0 * * * *',
};
