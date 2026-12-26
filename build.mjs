import * as esbuild from 'esbuild';
import fs from 'fs';
const g = { react: 'window.React', 'react-dom/client': 'window.ReactDOM', gsap: 'window.gsap', 'gsap/ScrollTrigger': '{ScrollTrigger:window.ScrollTrigger}', lenis: 'window.Lenis' };
const globals = { name: 'globals', setup(b) {
  b.onResolve({ filter: /^(react|react-dom\/client|gsap|gsap\/ScrollTrigger|lenis)$/ }, a => ({ path: a.path, namespace: 'g' }));
  b.onLoad({ filter: /.*/, namespace: 'g' }, a => ({ contents: `module.exports=${g[a.path]}` }));
} };
const r = await esbuild.build({ entryPoints: ['src/App.tsx'], bundle: true, minify: true, write: false, format: 'iife', plugins: [globals] });
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/dry-light.html', fs.readFileSync('index.html', 'utf8').replace('/*APP*/', () => r.outputFiles[0].text));
