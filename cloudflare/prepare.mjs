import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync, copyFileSync, lstatSync, existsSync} from 'node:fs';
import {dirname} from 'node:path';

// Build from a clean Git checkout. Never stage arbitrary files or previous output.
const paths=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(p=>
  /^(?:assets\/|data\/|materiale\/|media\/|kishat\/|(?:index|harta|fiset|muzika|404)\.html$|manifest\.webmanifest$|sw\.js$|robots\.txt$|sitemap\.xml$)/.test(p));
const out='.cf-public', videos={}, chunk=16*1024*1024;
if(existsSync(out))throw Error('Use a fresh checkout to avoid stale public files.');
for(const path of paths){
  if(!lstatSync(path).isFile()||path.split('/').some(s=>s.startsWith('.')))throw Error(path);
  if(!/\.mp4$/i.test(path)){
    if(lstatSync(path).size>25*1024*1024)throw Error('Large asset: '+path);
    mkdirSync(dirname(out+'/'+path),{recursive:true});
    copyFileSync(path,out+'/'+path);
    continue;
  }
  const bytes=readFileSync(path),hash=createHash('sha256').update(bytes).digest('hex');
  if(!bytes.length||bytes.toString('ascii',4,8)!=='ftyp')throw Error('Invalid MP4: '+path);
  const key=hash.slice(0,32);
  videos['/'+path]={name:path.split('/').pop(),key,size:bytes.length,chunk,tag:'"'+hash+'"',download:false};
  mkdirSync(out+'/parts',{recursive:true});
  for(let offset=0;offset<bytes.length;offset+=chunk)
    writeFileSync(out+'/parts/'+key+'-'+offset/chunk+'.bin',bytes.subarray(offset,offset+chunk));
}
writeFileSync('cloudflare/videos.json',JSON.stringify(videos));
console.log(paths.length+' files, '+Object.keys(videos).length+' videos');

// Optional public namespace identifier, supplied by Workers Builds.
if(process.env.IG_FEED_ID){
  const id=process.env.IG_FEED_ID.trim();
  if(!/^[a-f0-9]{32}$/i.test(id))throw Error('Invalid IG_FEED_ID');
  const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'));
  config.kv_namespaces=[{binding:'IG_FEED',id}];
  writeFileSync('wrangler.jsonc',JSON.stringify(config,null,2));
}
