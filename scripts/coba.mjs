// Menjalankan aplikasi di laptop ini saja, dengan data percobaan. Tidak tersambung ke Cloudflare atau data asli.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const [a, b] = process.versions.node.split('.').map(Number);
if (a < 22 || (a === 22 && b < 19)) { console.error('\nNode.js di laptop ini terlalu lama. Pasang versi LTS terbaru dari https://nodejs.org, lalu coba lagi.\n'); process.exit(1); }
const port = process.env.PORT || '8787', url = `http://localhost:${port}`, bin = 'node_modules/wrangler/bin/wrangler.js';
if (await fetch(url).then(() => true, () => false)) { console.error(`\n${url} sudah dipakai. Tutup dulu jendela percobaan yang lama, lalu coba lagi.\n`); process.exit(1); }
if (!existsSync(bin)) {
  console.log('\nPertama kali: memasang perlengkapan dulu, butuh internet dan beberapa menit...\n');
  if (spawnSync('npm ci --no-audit --no-fund', { stdio: 'inherit', shell: true }).status !== 0) { console.error('\nPemasangan gagal. Periksa internet, lalu coba lagi.\n'); process.exit(1); }
}
// Data percobaan disimpan di luar folder aplikasi, jadi tetap ada setelah mengunduh versi baru
const data = process.env.DATA_COBA || join(homedir(), 'elev-up-data-percobaan');
const app = spawn(process.execPath, [bin, 'dev', '--local', '--ip', '127.0.0.1', '--port', port, '--persist-to', data, '--var', 'SETUP_KEY:coba-di-laptop', '--show-interactive-dev-session=false'],
  { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' } });
app.on('exit', (c) => process.exit(c ?? 0));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => app.kill());
console.log('\nMenyiapkan aplikasi...');
let ok = false;
for (let i = 0; i < 120 && !ok; i++) { await new Promise((r) => setTimeout(r, 500)); ok = await fetch(url + '/api/status').then((r) => r.ok, () => false); }
if (!ok) { console.error('\nAplikasi belum bisa dibuka. Kirim tangkapan layar jendela ini.\n'); app.kill(); } else {
  console.log(`\nSIAP. Buka ${url} di Chrome.\nBiarkan jendela ini terbuka. Untuk berhenti, tutup jendela ini.\n`);
  if (!process.env.TANPA_BROWSER) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    spawn(cmd, args, { stdio: 'ignore' }).on('error', () => {});
  }
}
