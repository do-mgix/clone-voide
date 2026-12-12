import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PROJECTS_ROOT = path.resolve(ROOT_DIR, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const EVOVE_WEB_DIR = process.env.EVOVE_WEB_DIR || path.join(PROJECTS_ROOT, 'evove', 'apps', 'web');
const INFINITV_DIR = process.env.INFINITV_DIR || path.join(PROJECTS_ROOT, 'infinitv');
const ST_CLOCK_DIR = process.env.ST_CLOCK_DIR || path.join(PROJECTS_ROOT, 'st-clock');
const EVOVE_API_BASE = process.env.EVOVE_API_BASE || 'https://api.voide.shop';

const BACK_LINK_SNIPPET = `
  <a
    href="/"
    aria-label="Voltar ao seletor de projetos VOIDE"
    style="position:fixed;top:14px;right:16px;z-index:9999;display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;background:rgba(12,12,12,0.72);color:#f5f5f5;border:1px solid rgba(255,255,255,0.16);backdrop-filter:blur(8px);font-family:system-ui,-apple-system,sans-serif;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;opacity:0.55;transition:opacity 0.2s ease,border-color 0.2s ease;"
    onmouseenter="this.style.opacity='1';this.style.borderColor='rgba(255,255,255,0.4)'"
    onmouseleave="this.style.opacity='0.55';this.style.borderColor='rgba(255,255,255,0.16)'"
  >&larr; voide.shop</a>`;

function ensureDirClean(dirPath) {
  fs.rmSync(dirPath, { recursive: true, force: true });
  fs.mkdirSync(dirPath, { recursive: true });
}

function injectBaseAndBackLink(html, baseHref, { includeBackLink = true } = {}) {
  let out = html;

  if (!/<base\s/i.test(out)) {
    out = out.replace(/(<head[^>]*>)/i, `$1\n  <base href="${baseHref}" />`);
  }

  if (includeBackLink && !out.includes('Voltar ao seletor de projetos VOIDE')) {
    out = out.replace(/(<body[^>]*>)/i, `$1${BACK_LINK_SNIPPET}`);
  }

  return out;
}

function syncEvove() {
  if (!fs.existsSync(EVOVE_WEB_DIR)) {
    throw new Error(`EVOVE web dir not found: ${EVOVE_WEB_DIR}`);
  }

  const dest = path.join(PUBLIC_DIR, 'evove');
  ensureDirClean(dest);

  console.log(`[evove] Building from ${EVOVE_WEB_DIR} (API: ${EVOVE_API_BASE})...`);
  const viteBin = path.join(EVOVE_WEB_DIR, 'node_modules', '.bin', 'vite');
  const cmd = fs.existsSync(viteBin) ? viteBin : 'npx';
  const args = fs.existsSync(viteBin)
    ? ['build', '--base=/evove/', `--outDir=${dest}`, '--emptyOutDir']
    : ['vite', 'build', '--base=/evove/', `--outDir=${dest}`, '--emptyOutDir'];

  execFileSync(cmd, args, {
    cwd: EVOVE_WEB_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_API_BASE: EVOVE_API_BASE,
    },
  });

  // Ensure root-relative font URLs in built CSS resolve under /evove/fonts/
  const assetsDir = path.join(dest, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const file of fs.readdirSync(assetsDir)) {
      if (!file.endsWith('.css')) continue;
      const cssPath = path.join(assetsDir, file);
      const css = fs.readFileSync(cssPath, 'utf8');
      const patched = css
        .replaceAll('url("/fonts/', 'url("/evove/fonts/')
        .replaceAll("url('/fonts/", "url('/evove/fonts/")
        .replaceAll('url(/fonts/', 'url(/evove/fonts/');
      if (patched !== css) {
        fs.writeFileSync(cssPath, patched, 'utf8');
      }
    }
  }

  console.log(`[evove] Synced to ${path.relative(ROOT_DIR, dest)}`);
}

function syncInfinitv() {
  if (!fs.existsSync(INFINITV_DIR)) {
    throw new Error(`InfiniTV dir not found: ${INFINITV_DIR}`);
  }

  const dest = path.join(PUBLIC_DIR, 'infinitv');
  ensureDirClean(dest);

  const files = ['index.html', 'styles.css', 'channels.js', 'app.js'];
  for (const file of files) {
    const src = path.join(INFINITV_DIR, file);
    const target = path.join(dest, file);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing InfiniTV file: ${src}`);
    }

    if (file === 'index.html') {
      const html = fs.readFileSync(src, 'utf8');
      fs.writeFileSync(target, injectBaseAndBackLink(html, '/infinitv/'), 'utf8');
    } else if (file === 'app.js') {
      let js = fs.readFileSync(src, 'utf8');
      // Static hosting returns HTML (200) on catch-all routes for /api/random-videos.
      // Detect non-JSON responses so InfiniTV immediately switches to the local deck cleanly.
      const originalCheck = 'if (res.status === 404 || res.status === 405) {';
      const enhancedCheck =
        "const contentType = res.headers.get('content-type') || '';\n        if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {";
      if (js.includes(originalCheck)) {
        js = js.replace(originalCheck, enhancedCheck);
      }
      fs.writeFileSync(target, js, 'utf8');
    } else {
      fs.copyFileSync(src, target);
    }
  }

  console.log(`[infinitv] Synced to ${path.relative(ROOT_DIR, dest)}`);
}

function syncStClock() {
  if (!fs.existsSync(ST_CLOCK_DIR)) {
    throw new Error(`ST-Clock dir not found: ${ST_CLOCK_DIR}`);
  }

  const dest = path.join(PUBLIC_DIR, 'st-clock');
  ensureDirClean(dest);

  const files = ['index.html', 'styles.css', 'script.js'];
  for (const file of files) {
    const src = path.join(ST_CLOCK_DIR, file);
    const target = path.join(dest, file);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing ST-Clock file: ${src}`);
    }

    if (file === 'index.html') {
      const html = fs.readFileSync(src, 'utf8');
      fs.writeFileSync(target, injectBaseAndBackLink(html, '/st-clock/'), 'utf8');
    } else {
      fs.copyFileSync(src, target);
    }
  }

  console.log(`[st-clock] Synced to ${path.relative(ROOT_DIR, dest)}`);
}

syncEvove();
syncInfinitv();
syncStClock();
console.log('All web projects synced successfully.');
