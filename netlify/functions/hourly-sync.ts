import {schedule} from '@netlify/functions';
import {connectLambda} from '@netlify/blobs';
import {runRssSync} from '../../server/rssService.ts';

export const handler = schedule('0 * * * *', async (event) => {
  const rawEvent = event as unknown as {blobs?: string; headers?: Record<string, string>};
  if (rawEvent?.blobs && rawEvent?.headers) {
    connectLambda({
      blobs: rawEvent.blobs,
      headers: rawEvent.headers,
    });
  }

  const summary = await runRssSync(5000);
  console.log('Netlify hourly RSS sync complete:', summary);
  return {
    statusCode: 200,
    body: JSON.stringify(summary),
  };
});
