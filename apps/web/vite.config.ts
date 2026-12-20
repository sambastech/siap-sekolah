import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const rootDir = path.resolve(import.meta.dirname, '../..');
  const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')) as {
    version?: string;
  };
  const appVersion = rootPkg.version || '0.1.0-beta.1';
  const rootEnv = loadEnv(mode, rootDir, '');
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiPort = rootEnv.API_PORT || '3000';
  const apiTarget = env.VITE_API_PROXY_TARGET || `http://localhost:${apiPort}`;
  const webPort = Number(env.VITE_PORT || rootEnv.WEB_PORT || 5173);

  return {
    envDir: rootDir,
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: webPort,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: false,
        },
      },
    },
  };
});
