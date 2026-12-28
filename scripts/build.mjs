// Menyusun folder dist/ yang ditayangkan: salin web/, buat CSS, salin pustaka, lalu buat service worker.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'); process.chdir(root);
const nm = (p) => join('node_modules', p);
rmSync('dist', { recursive: true, force: true }); cpSync('web', 'dist', { recursive: true });
mkdirSync('dist/vendor', { recursive: true }); mkdirSync('dist/fonts', { recursive: true });
Object.entries({ chart: 'chart.js/dist/chart.umd.js', papaparse: 'papaparse/papaparse.min.js', xlsx: 'xlsx/dist/xlsx.full.min.js', jszip: 'jszip/dist/jszip.min.js', pdf: 'pdfjs-dist/build/pdf.min.js', 'pdf.worker': 'pdfjs-dist/build/pdf.worker.min.js',
  jspdf: 'jspdf/dist/jspdf.umd.min.js', autotable: 'jspdf-autotable/dist/jspdf.plugin.autotable.min.js' })
  .forEach(([k, v]) => writeFileSync(`dist/vendor/${k}.js`, readFileSync(nm(v), 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n')));
const face = [['DM Sans', 'dm-sans', '100 1000', 'normal'], ['Lora', 'lora', '400 700', 'normal'], ['Lora', 'lora', '400 700', 'italic'], ['Lexend', 'lexend', '100 900', 'normal'], ['Gelasio', 'gelasio', '400 700', 'normal'], ['Gelasio', 'gelasio', '400 700', 'italic']].map(([fam, pkg, w, st]) => {
  const f = `${pkg}-latin-wght-${st}.woff2`; cpSync(nm(`@fontsource-variable/${pkg}/files/${f}`), `dist/fonts/${f}`);
  return `@font-face{font-family:'${fam}';font-style:${st};font-weight:${w};font-display:swap;src:url(/fonts/${f}) format('woff2')}`; });
writeFileSync('dist/css/fonts.css', face.join('\n'));
execFileSync(process.execPath, [nm('tailwindcss/lib/cli.js'), '-c', 'tailwind.config.cjs', '-i', 'src/tailwind.css', '-o', 'dist/css/tailwind.css', '--minify'], { stdio: ['ignore', 'ignore', 'inherit'] });
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk('dist').map((p) => p.slice(4).replace(/\\/g, '/')).filter((p) => p !== '/_headers').sort();
const h = createHash('sha256'); files.forEach((f) => h.update(f).update(readFileSync('dist' + f)));
const version = h.digest('hex').slice(0, 12), lazy = /^\/(vendor\/(xlsx|jszip|pdf|jspdf|autotable)|fonts\/(lexend|gelasio))/; // pustaka besar dan huruf khusus slide diunduh hanya bila dipakai
const shell = files.filter((f) => !lazy.test(f)).map((f) => (f === '/index.html' ? '/' : f));
writeFileSync('dist/sw.js', readFileSync('src/sw.js', 'utf8').replace('__VERSION__', version).replace('__FILES__', JSON.stringify(shell)));
console.log(`Versi ${version}, ${files.length} file`);
