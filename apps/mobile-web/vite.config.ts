import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

function mednivoSharedDbPlugin(): Plugin {
  const dbFilePath = path.resolve(__dirname, '../../.mednivo-saas-db.json');

  const attachMiddleware = (middlewares: any) => {
    middlewares.use('/__mednivo_saas_db', (req: any, res: any) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Content-Type', 'application/json');

      if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.end();
        return;
      }

      if (req.method === 'GET') {
        try {
          if (fs.existsSync(dbFilePath)) {
            const raw = fs.readFileSync(dbFilePath, 'utf8');
            res.statusCode = 200;
            res.end(raw || '{}');
            return;
          }
        } catch {
          // fallback empty
        }
        res.statusCode = 200;
        res.end('{"empty":true}');
        return;
      }

      if (req.method === 'POST') {
        let body = '';
        req.on('data', (chunk: Buffer) => {
          body += chunk.toString('utf8');
        });
        req.on('end', () => {
          try {
            if (body && body.trim().startsWith('{')) {
              fs.writeFileSync(dbFilePath, body, 'utf8');
            }
            res.statusCode = 200;
            res.end('{"ok":true}');
          } catch {
            res.statusCode = 500;
            res.end('{"ok":false}');
          }
        });
        return;
      }

      res.statusCode = 405;
      res.end('{"error":"Method not allowed"}');
    });
  };

  return {
    name: 'mednivo-shared-saas-db',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), mednivoSharedDbPlugin()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@mednivo/types': path.resolve(__dirname, '../../packages/types/src/index.ts'),
      '@mednivo/i18n': path.resolve(__dirname, '../../packages/i18n/src/index.ts'),
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'lucide-react'],
  },
  server: {
    port: 3000,
    host: true,
    watch: {
      usePolling: true,
      interval: 400,
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**'],
    },
  },
});
