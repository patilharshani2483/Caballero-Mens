import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { spawn } from 'node:child_process';
import net from 'node:net';

// `npm run dev` also starts the backend (server.js on :5000), so the store
// never shows "couldn't load the collection" because only half was running.
// If something is already listening on :5000 it is left alone.
const API_PORT = Number(process.env.PORT) || 5000;
const portInUse = (port) => new Promise((resolve) => {
  const s = net.connect({ port, host: '127.0.0.1' });
  s.once('connect', () => { s.destroy(); resolve(true); });
  s.once('error', () => resolve(false));
});

const backend = () => ({
  name: 'caballero-backend',
  apply: 'serve',
  async configureServer(server) {
    if (globalThis.__caballeroApi && !globalThis.__caballeroApi.killed) return; // survives config reloads
    if (await portInUse(API_PORT)) {
      server.config.logger.info(`  ➜  Backend: already running on http://localhost:${API_PORT}`);
      return;
    }
    const child = spawn(process.execPath, ['server.js'], { stdio: 'inherit', env: process.env });
    globalThis.__caballeroApi = child;
    server.config.logger.info(`  ➜  Backend: starting on http://localhost:${API_PORT}`);
    const stop = () => { if (!child.killed) child.kill(); };
    process.once('exit', stop);
    process.once('SIGINT', () => { stop(); process.exit(0); });
    process.once('SIGTERM', () => { stop(); process.exit(0); });
    child.on('exit', (code) => {
      globalThis.__caballeroApi = null;
      if (code) server.config.logger.error(`Backend stopped (exit code ${code}). Fix the error above, then save any file or restart "npm run dev".`);
    });
  },
});

export default defineConfig({
  plugins: [react(), backend()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
