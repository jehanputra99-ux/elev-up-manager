// Menyusun .pratinjau/hasil: aplikasi lengkap yang jalan di panel samping chat, tanpa Cloudflare dan tanpa data asli.
import { cpSync, rmSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync, execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'));
const SQL = '.pratinjau/alat/node_modules/sql.js/dist/sql-asm.js', out = '.pratinjau/hasil';
if (!existsSync(SQL)) execSync('npm install --prefix .pratinjau/alat --no-audit --no-fund sql.js@1.15.2', { stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/build.mjs'], { stdio: 'inherit' });
rmSync(out, { recursive: true, force: true }); cpSync('dist', out, { recursive: true });
['sw.js', '_headers', 'manifest.webmanifest', 'js/pwa.js'].forEach((f) => rmSync(join(out, f), { force: true }));
const edit = (f, fn) => writeFileSync(join(out, f), fn(readFileSync(join(out, f), 'utf8')));
cpSync(SQL, join(out, 'vendor/sql.js'));
buildSync({ entryPoints: ['pratinjau/layar.js'], outfile: join(out, 'js/pratinjau.js'), bundle: true, format: 'iife', inject: ['pratinjau/respons.js'], charset: 'utf8',
  define: { ISI_SABUK: existsSync('.pratinjau/isi-sabuk.json') ? JSON.stringify(JSON.parse(readFileSync('.pratinjau/isi-sabuk.json', 'utf8'))) : 'null' } });
// di panel, alamat file harus relatif
edit('css/fonts.css', (s) => s.replaceAll('url(/fonts/', 'url(../fonts/'));
for (const f of readdirSync(join(out, 'js'))) edit('js/' + f, (s) => s.replaceAll('`/vendor/', '`vendor/').replaceAll("'/vendor/", "'vendor/"));
// penerbit artifact menolak karakter kontrol mentah di dalam file teks
for (const f of readdirSync(join(out, 'vendor'))) edit('vendor/' + f, (s) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, (c) => '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0')));
edit('index.html', (s) => s.replace(/\s*<link rel="manifest"[^>]*>/, '').replaceAll('href="/', 'href="').replace(/\s*<script src="js\/pwa.js"><\/script>/, '')
  .replace(/<title>.*?<\/title>/, '<title>Pratinjau Elev-Up Manager</title>\n  <meta name="claude:search" content="Pratinjau aplikasi manajemen training Bagi Kopi dengan data contoh. Pilih peran Master Trainer, Store Trainer, atau Crew untuk mencoba jadwal, absen selfie, materi, dan post-test.">')
  .replace('<script src="js/app.js"></script>', '<script src="vendor/sql.js"></script>\n  <script src="js/pratinjau.js"></script>\n  <script src="js/app.js"></script>'));
console.log('Pratinjau siap di ' + out);
