import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {createServer as createViteServer} from 'vite';
import {createApiApp} from './server/app.ts';
import {runRssSync} from './server/rssService.ts';
import {loadStore, saveStore} from './server/store.ts';

const PORT = Number(process.env.PORT) || 3000;
const HOURLY_MS = 60 * 60 * 1000;

async function startServer() {
  const app = createApiApp();

  const initialStore = await loadStore();
  if (!initialStore.syncMeta.nextSyncAt) {
    initialStore.syncMeta.nextSyncAt = new Date(Date.now() + HOURLY_MS).toISOString();
    await saveStore(initialStore);
  }

  runRssSync(7000).catch((err) => {
    console.error('Initial RSS sync error:', err);
  });

  const syncTimer = setInterval(() => {
    runRssSync(7000, {forceTopFifteen: true}).catch((err) => {
      console.error('Scheduled hourly RSS sync error:', err);
    });
  }, HOURLY_MS);
  syncTimer.unref();

  const httpServer = http.createServer(app);

  const isCompiledServer = process.argv[1]?.endsWith('server.js') ?? false;
  const isProd =
    (isCompiledServer || process.env.NODE_ENV === 'production') &&
    fs.existsSync(path.resolve('dist'));

  if (isProd) {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Prek's News Updater server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
