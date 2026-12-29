// Assemble tout le jeu dans un seul fichier HTML autonome : dist/douat.html
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = p => path.join(root, p);
const js = (await build({ entryPoints: [at('src/main.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, charset: 'utf8', alias: { 'three/addons': at('vendor/three/postprocessing.min.js'), three: at('vendor/three/three.module.min.js') } })).outputFiles[0].text;
const css = fs.readFileSync(at('css/style.css'), 'utf8').replace(/url\(\.\.\/(assets\/fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(at(f)).toString('base64')})`);
const html = fs.readFileSync(at('index.html'), 'utf8').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`).replace(/<script type="importmap">.*?<\/script>\n/s, '').replace(/<script type="module" src="src\/main.js"><\/script>/, () => `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>`);
fs.mkdirSync(at('dist'), { recursive: true }); fs.writeFileSync(at('dist/douat.html'), html); console.log('dist/douat.html', (html.length / 1024).toFixed(0) + ' Ko');
