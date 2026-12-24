// Ndërton bibliotekat e jashtme nga versionet e fiksuara te package.json në assets/vendor/. Asnjë CDN në faqe.
//   node vendor.mjs [emri]
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import esbuild from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url)), out = resolve(here, '../assets/vendor'); mkdirSync(out, {recursive:true});
const pkg = name => JSON.parse(readFileSync(join(here, 'node_modules', name, 'package.json'), 'utf8'));
// emri → [hyrja, paketat e përfshira]
export const LIBS = {
  thumbhash:["export {thumbHashToDataURL as url} from 'thumbhash'", ['thumbhash'], 'VKThumbHash'],
  kerkim:["export {default as MiniSearch} from 'minisearch'", ['minisearch'], 'VKMiniSearch'],
  galeri:["import 'photoswipe/style.css'; export {default as PhotoSwipe} from 'photoswipe'", ['photoswipe'], 'VKPhotoSwipe'],
  levizje:["export {animate, spring, stagger} from 'motion'", ['motion'], 'VKMotion'],
  pastro:["export {default as DOMPurify} from 'dompurify'", ['dompurify'], 'VKPurify'],
  gjeo:["export {length, along, lineString, point, distance, bbox, featureCollection, nearestPointOnLine, bearing} from '@turf/turf'", ['@turf/turf'], 'VKTurf']
};
// Nga TimelineJS merret vetëm boshti kohor. Pjesët për Twitter, YouTube, Google etj. nuk hyjnë fare në faqe.
const TIMELINE = '@knight-lab/timelinejs/src/js/';
const only_axis = {name:'vetem-boshti', setup(build) {
  const parts = {media:'export const lookupMediaType = () => null', net:'export const fetchJSON = () => Promise.reject(Error("pa rrjet"))', purify:'export default globalThis.VKPurify.DOMPurify(globalThis)'};
  for (const [name, filter] of [['media', /media\/MediaType$/], ['net', /net\/Net$/], ['purify', /^dompurify$/]]) build.onResolve({filter}, () => ({path:name, namespace:'bosh'}));
  build.onLoad({filter:/.*/, namespace:'bosh'}, ({path}) => ({contents:parts[path]}));
}};
LIBS.boshti = [`export {TimeNav} from '${TIMELINE}timenav/TimeNav.js'; export {TimelineConfig} from '${TIMELINE}core/TimelineConfig.js'; export {Language} from '${TIMELINE}language/Language.js'`, ['@knight-lab/timelinejs'], 'VKBoshti', [only_axis]];
LIBS.harta3d = ["import 'maplibre-gl/dist/maplibre-gl.css'; export {Map, Marker, NavigationControl, AttributionControl, LngLatBounds, setWorkerUrl} from 'maplibre-gl'", ['maplibre-gl'], 'VKHarta3D'];
LIBS['harta3d-punetori'] = [readFileSync(join(here, 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'), 'utf8'), ['maplibre-gl'], 'VKHarta3DPunetori'];
const licence = names => names.map(name => { const p = pkg(name); return `${name} ${p.version} (${p.license}) ${typeof p.homepage === 'string' ? p.homepage : ''}`.trim(); }).join(' · ');
const only = process.argv[2], rows = [];
for (const [name, [entry, packages, globalName, plugins = []]] of Object.entries(LIBS)) {
  if (only && only !== name) continue;
  const result = await esbuild.build({stdin:{contents:entry, resolveDir:here}, bundle:true, minify:true, format:'iife', globalName, plugins, logOverride:{'empty-import-meta':'silent'}, target:'es2022', charset:'utf8', legalComments:'none', treeShaking:true,
    outdir:out, entryNames:name, write:false, loader:{'.svg':'dataurl', '.png':'dataurl'}, banner:{js:`/*! ${licence(packages)} */`, css:`/*! ${licence(packages)} */`}});
  for (const file of result.outputFiles) {
    const css = file.path.endsWith('.css'), path = join(out, name + (css ? '.css' : '.js')), text = css ? file.text : file.text.replace(/^((?:\/\*!.*?\*\/\s*)?)(?:"use strict";)?var /, `$1"use strict";var `);
    writeFileSync(path, text); rows.push([name + (css ? '.css' : '.js'), text.length, gzipSync(text).length]);
  }
  for (const p of packages) for (const file of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'license']) { const from = join(here, 'node_modules', p, file); if (existsSync(from)) { copyFileSync(from, join(out, p.replace(/[@/]/g, '_').replace(/^_/, '') + '.LICENSE.txt')); break; } }
}
console.table(rows.map(([file, raw, gz]) => ({file, KB:Math.round(raw / 1024), gzip:+(gz / 1024).toFixed(1)})));
