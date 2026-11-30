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

function mednivoApkDownloadPlugin(): Plugin {
  const apkFilePath = path.resolve(__dirname, '../../MedNivo.apk');

  const attachApkMiddleware = (middlewares: any) => {
    middlewares.use((req: any, res: any, next: any) => {
      const reqPath = (req.url || '/').split('?')[0];

      if (reqPath === '/MedNivo.apk' && (req.method === 'GET' || req.method === 'HEAD')) {
        if (!fs.existsSync(apkFilePath)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain');
          res.end('MedNivo.apk not found');
          return;
        }
        const stat = fs.statSync(apkFilePath);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
        res.setHeader('Content-Disposition', 'attachment; filename="MedNivo.apk"');
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Cache-Control', 'no-store');
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(apkFilePath).pipe(res);
        return;
      }

      if ((reqPath === '/download-app' || reqPath === '/apk') && req.method === 'GET') {
        const sizeMb = fs.existsSync(apkFilePath)
          ? (fs.statSync(apkFilePath).size / (1024 * 1024)).toFixed(2)
          : '3.66';
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Download MedNivo Android App (APK)</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
    body { margin: 0; min-height: 100vh; background: #FAF8FF; color: #0F172A; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .card { width: 100%; max-width: 440px; background: #FFFFFF; border: 1px solid #E9D5FF; border-radius: 28px; padding: 28px 24px; box-shadow: 0 20px 40px rgba(124, 58, 237, 0.12); text-align: center; }
    .badge { display: inline-block; padding: 5px 12px; border-radius: 999px; background: #F3E8FF; color: #6D28D9; font-size: 11px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }
    h1 { margin: 14px 0 6px; font-size: 24px; font-weight: 900; }
    .sub { margin: 0 0 20px; font-size: 13px; color: #475569; line-height: 1.5; }
    .btn { display: block; width: 100%; padding: 15px 18px; border-radius: 16px; background: #7C3AED; color: #FFFFFF; font-size: 15px; font-weight: 800; text-decoration: none; box-shadow: 0 10px 24px rgba(124, 58, 237, 0.3); }
    .meta { margin: 14px 0 18px; font-size: 12px; color: #64748B; font-weight: 600; }
    .steps { text-align: left; background: #FAF8FF; border: 1px solid #EDE9FE; border-radius: 16px; padding: 14px 16px; font-size: 12px; color: #334155; line-height: 1.6; }
    .steps b { color: #5B21B6; }
    .back { display: inline-block; margin-top: 14px; font-size: 12px; font-weight: 700; color: #6D28D9; text-decoration: none; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">MedNivo Android Release • v1.0.0</span>
    <h1>Download MedNivo App</h1>
    <p class="sub">Standalone Android APK — search medicines near you, scan prescriptions, lock 60-min Smart Reserve QR, and test in 13 Indian languages.</p>
    <a class="btn" href="/MedNivo.apk" download="MedNivo.apk">&#11015; Download MedNivo.apk (${sizeMb} MB)</a>
    <p class="meta">Android 7.0+ &bull; Signed Release APK</p>
    <div class="steps">
      <b>Quick Install Steps:</b><br />
      1. Tap <b>Download MedNivo.apk</b> above.<br />
      2. Open the downloaded file &amp; allow <b>Install unknown apps</b> if asked.<br />
      3. If Play Protect prompts, tap <b>More details &rarr; Install anyway</b>.
    </div>
    <a class="back" href="/">&larr; Open Web App</a>
  </div>
</body>
</html>`);
        return;
      }

      next();
    });
  };

  return {
    name: 'mednivo-apk-download',
    configureServer(server) {
      attachApkMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachApkMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), mednivoSharedDbPlugin(), mednivoApkDownloadPlugin()],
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
