import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const APK_PATH = path.resolve(process.cwd(), 'MedNivo.apk');
const PORT = Number(process.env.APK_SHARE_PORT || 8090);

const DOWNLOAD_PAGE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Download MedNivo Android App (APK)</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
    body { margin: 0; min-height: 100vh; background: #FAF8FF; color: #0F172A; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .card { width: 100%; max-width: 420px; background: #FFFFFF; border: 1px solid #E9D5FF; border-radius: 28px; padding: 28px 24px; box-shadow: 0 20px 40px rgba(124, 58, 237, 0.12); text-align: center; }
    .badge { display: inline-block; padding: 5px 12px; border-radius: 999px; background: #F3E8FF; color: #6D28D9; font-size: 11px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }
    h1 { margin: 14px 0 6px; font-size: 24px; font-weight: 900; }
    .sub { margin: 0 0 20px; font-size: 13px; color: #475569; line-height: 1.5; }
    .btn { display: block; width: 100%; padding: 15px 18px; border-radius: 16px; background: #7C3AED; color: #FFFFFF; font-size: 15px; font-weight: 800; text-decoration: none; box-shadow: 0 10px 24px rgba(124, 58, 237, 0.3); }
    .btn:active { transform: scale(0.99); }
    .meta { margin: 14px 0 20px; font-size: 12px; color: #64748B; font-weight: 600; }
    .steps { text-align: left; background: #FAF8FF; border: 1px solid #EDE9FE; border-radius: 16px; padding: 14px 16px; font-size: 12px; color: #334155; line-height: 1.6; }
    .steps b { color: #5B21B6; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">MedNivo Android Beta • v1.0.0</span>
    <h1>Download MedNivo</h1>
    <p class="sub">Find genuine medicines near you, check live pharmacy stock, upload prescriptions, and order in 13 Indian languages.</p>
    <a class="btn" href="/MedNivo.apk" download="MedNivo.apk">⬇ Download MedNivo.apk (3.2 MB)</a>
    <p class="meta">Android 7.0+ • Signed Release APK</p>
    <div class="steps">
      <b>Quick Install Steps:</b><br />
      1. Tap <b>Download MedNivo.apk</b> above.<br />
      2. Open the downloaded file &amp; allow <b>Install unknown apps</b> if asked.<br />
      3. If Play Protect prompts, tap <b>More details → Install anyway</b>.
    </div>
  </div>
</body>
</html>`;

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(DOWNLOAD_PAGE_HTML);
    return;
  }

  if (urlPath === '/MedNivo.apk') {
    if (!fs.existsSync(APK_PATH)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('MedNivo.apk not found');
      return;
    }
    const stat = fs.statSync(APK_PATH);
    res.writeHead(200, {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="MedNivo.apk"',
      'Content-Length': stat.size,
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(APK_PATH).pipe(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`MedNivo APK share server listening on http://0.0.0.0:${PORT}`);
});

