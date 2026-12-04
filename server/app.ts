import express, {type Express} from 'express';
import {handleApiRequest} from './apiHandler.ts';

export function createApiApp(): Express {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.use(['/api', '/.netlify/functions/api'], async (req, res) => {
    try {
      const host = req.headers.host || 'localhost';
      const url = new URL(req.originalUrl, `http://${host}`);
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === 'string') {
          headers.set(key, value);
        } else if (Array.isArray(value)) {
          headers.set(key, value.join(', '));
        }
      }

      const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
      let body: string | undefined;
      if (hasBody && req.body !== undefined) {
        body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
        headers.delete('content-length');
      }

      const webReq = new Request(url.toString(), {
        method: req.method,
        headers,
        body,
      });

      const webRes = await handleApiRequest(webReq);
      res.status(webRes.status);
      webRes.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const text = await webRes.text();
      res.send(text);
    } catch (err) {
      console.error('Express API bridge error:', err);
      res.status(500).json({error: 'Internal server error.'});
    }
  });

  return app;
}
