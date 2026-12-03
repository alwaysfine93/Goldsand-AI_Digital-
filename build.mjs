import { readdir, readFile, writeFile, mkdir, copyFile, rm, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');
const source = join(root, 'images');
const ext = /\.(?:jpe?g|png|webp|gif|avif|bmp)$/i;
const sorter = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
const manifest = {};
async function list(dir) {
  try { return await readdir(dir, { withFileTypes: true }); }
  catch (e) { if (e.code === 'ENOENT') return []; throw e; }
}
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (let n = 1; n <= 12; n++) {
  const id = String(n).padStart(2, '0');
  const folder = `activity${id}`;
  const input = join(source, folder);
  const output = join(dist, 'images', folder);
  const files = (await list(input)).filter(f => f.isFile() && !f.name.startsWith('.') && ext.test(f.name)).map(f => f.name).sort((a,b)=>sorter.compare(a,b)||a.localeCompare(b));
  manifest[id] = files.map(name => `images/${folder}/${encodeURIComponent(name)}`);
  if (files.length) await mkdir(output, { recursive: true });
  for (const name of files) await copyFile(join(input, name), join(output, name));
  console.log(`${folder}: ${files.length} photos`);
}
// Edutech assets are embedded in the HTML; copy any local alternatives too.
const eduSrc=join(source,'edutech'),eduDest=join(dist,'images','edutech');
for(const f of await list(eduSrc)){
  if(f.isFile()&&ext.test(f.name)&&!f.name.startsWith('.')){
    await mkdir(eduDest,{recursive:true});
    await copyFile(join(eduSrc,f.name),join(eduDest,f.name));
  }
}
const html = await readFile(join(root, 'index.html'), 'utf8');
const marker = '<script id="activity-photo-manifest" type="application/json">null</script>';
if (!html.includes(marker)) throw new Error('Photo manifest marker missing in source index.html.');
const safeJson = JSON.stringify(manifest).replace(/</g, '\\u003c');
await writeFile(join(dist, 'index.html'), html.replace(marker, `<script id="activity-photo-manifest" type="application/json">${safeJson}</script>`));
console.log(`Built ${Object.values(manifest).flat().length} photos in dist/index.html`);
