// Builds the game: bundles src/game.js (three.js + game code) into src/template.html.
// Outputs: index.html (standalone site, GitHub Pages) and artifact.html (Claude artifact body).
import { build } from 'esbuild'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)); const root = path.join(dir, '..');
const r = await build({ entryPoints: [path.join(dir, 'game.js')], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const body = fs.readFileSync(path.join(dir, 'template.html'), 'utf8').replace('/*BUNDLE*/', () => js);
fs.writeFileSync(path.join(root, 'artifact.html'), body);
fs.writeFileSync(path.join(root, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>*,*::before,*::after{box-sizing:border-box}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}</style></head><body>' + body + '</body></html>');
console.log('built', body.length, 'bytes');
