// Optional preview server. No model sources, saves or project internals are served.
import {fieldSkies} from '../src/kanto/field-sites.js'
import {recordings} from '../src/music/recordings.js'
import {createServer} from 'node:http'
import {createReadStream,statSync,readFileSync} from 'node:fs'
import {extname,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {saveLinkPath} from '../src/save-link-format.js'
const root=fileURLToPath(new URL('../',import.meta.url))
// Candidates and older static releases use dist/. A linked Worker release
// keeps all public files in dist/client/ and its code outside that directory.
export function publicFiles(dir){
 const client=resolve(dir,'client')
 return statSync(resolve(client,'index.html'),{throwIfNoEntry:false})?.isFile()?client:dir
}
// A reused distribution folder can contain backdrops from an earlier build.
export const retiredBackdrops=['valley.webp','canyon.webp','skyreach.webp','crown.webp']
// Limit every distribution to the 151 base meshes. The full local manifest
// stays available to the Blender pipeline and the stand-alone rig inspector.
export function runtimeManifest(dir=root){
 const all=JSON.parse(readFileSync(resolve(dir,'assets/manifest.json')))
 const models={}
 for(let id=1;id<=151;id++){
  const entry=all[id],prefix='assets/models/'+String(id).padStart(3,'0')
  if(entry?.dex!==id||![prefix+'.js',prefix+'.bin'].includes(entry.path))throw Error('Missing standard model '+id)
  const {variants,...rest}=entry
  models[id]=rest
 }
 return models
}
export const manifestBytes=dir=>Buffer.from(JSON.stringify(runtimeManifest(dir)))
const mime={'.mp3':'audio/mpeg','.bin':'application/octet-stream','.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.xml':'application/xml; charset=utf-8','.woff2':'font/woff2','.svg':'image/svg+xml'}
export function staticFiles(dir=root,{offline=false}={}){
 const ok=new Set(['index.html','NOTICES.txt','assets/manifest.json','assets/game.js','assets/game.css',
 ...fieldSkies.map(k=>'assets/'+k+'.webp'),
 ...['cast','faces','shiny'].map(k=>'assets/icons-'+k+'.webp'),
 'assets/item-icons.webp','assets/crest.svg','assets/cast.webp','assets/atlas.webp','assets/atlas-night.webp','assets/faces.webp','assets/shiny.webp',
 ...['cinzel700','lora500','lora600','nunito-sans600','nunito-sans800'].map(s=>'assets/'+s+'.woff2')])
 const models=runtimeManifest(dir)
 const format=models[1].path.endsWith('.bin')?'mp3':'js'
 for(const key of Object.keys(recordings))ok.add('assets/music/'+key+'.'+format)
 if(!offline)for(const file of ['robots.txt','sitemap.xml','assets/pokemon-tactics.jpg','assets/pokemon-tactics-community-league-21.jpg','preview/community/Riverbend-Gym.png'])ok.add(file)
 for(const entry of Object.values(models))if(/^assets\/models\/\d+\.(?:js|bin)$/.test(entry.path)){
  ok.add(entry.path)
  ok.add(entry.path.replace('assets/models/','assets/motions/'))
 }
 return ok
}
export function preview(dir=root,port=0){
 dir=publicFiles(dir)
 const ok=staticFiles(dir)
 const manifest=manifestBytes(dir)
 let links
 const server=createServer((req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  if(req.url.startsWith(saveLinkPath)){
   links??=import('./save-link-preview.mjs').then(m=>m.linkPreview(server))
   return links.then(send=>send(req,res)).catch(()=>{res.writeHead(503);res.end()})
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end()}
  const key=req.url.split('?')[0].slice(1)||'index.html'
  if(key==='favicon.ico'){res.writeHead(204);return res.end()}
  if(!ok.has(key)){res.writeHead(404);return res.end('Not found')}
  const file=resolve(dir,key)
  const stat=statSync(file,{throwIfNoEntry:false})
  if(!stat?.isFile()){res.writeHead(404);return res.end('Not found')}
  const etag=`"${stat.size}-${Math.trunc(stat.mtimeMs)}"`
  res.setHeader('ETag',etag)
  res.setHeader('Cache-Control','no-cache')
  if(req.headers['if-none-match']===etag){res.writeHead(304);return res.end()}
  const filtered=key==='assets/manifest.json'
  res.writeHead(200,{'Content-Type':mime[extname(key)],'Content-Length':filtered?manifest.length:stat.size})
  if(req.method==='HEAD')return res.end()
  if(filtered)return res.end(manifest)
  createReadStream(file).on('error',()=>res.destroy()).pipe(res)
 })
 return new Promise((resolve,reject)=>{
  server.once('error',reject)
  server.listen(port,'127.0.0.1',()=>resolve(server))
 })
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const s=await preview(root,Number(process.argv[2]||process.env.PORT||4173))
 console.log('Pokémon Tactics at http://127.0.0.1:'+s.address().port+'/')
}

