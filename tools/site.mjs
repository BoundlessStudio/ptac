import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {existsSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,statSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {staticFiles,preview,runtimeManifest,retiredBackdrops} from './server.mjs'
import {rmSync} from 'node:fs'
import {variants} from '../src/variants.js'
import {recordings} from '../src/music/recordings.js'
import {hostedModel} from './hosted-glb.mjs'
const candidate=process.argv.includes('--candidate')
const site=resolve(candidate?'.work/kanto/candidate':process.env.TACTICS_SITE_DIR||'sites/legends-of-the-wild')
// Local browser suites use the flat candidate with the SQLite preview.
// A linked Site also needs the Worker and its private database migration.
const hosting=resolve(site,'.openai/hosting.json')
const worker=!candidate&&(existsSync(hosting)||existsSync(resolve(site,'.git'))||process.argv.includes('--worker'))
if(worker&&existsSync(hosting)){
 const config=JSON.parse(readFileSync(hosting,'utf8'))
 assert.ok(config.project_id&&config.d1==='DB'&&!config.static,'Use the save-link Worker manifest with a DB binding.')
}
const dir=resolve(site,worker?'dist/client':'dist')
if(process.argv.includes('--preview')){
 const listener=await preview(dir,Number(process.argv[3])||0)
 console.log('Local: http://127.0.0.1:'+listener.address().port+'/')
}else{
 const files=staticFiles()
 const models=runtimeManifest()
 mkdirSync(resolve(dir,'assets/models'),{recursive:true})
 mkdirSync(resolve(dir,'assets/music'),{recursive:true})
 // Only the verified playable sample is included from the preview archive.
 mkdirSync(resolve(dir,'preview/community'),{recursive:true})
 // Optional pose banks are independent of the base GLBs. Load only
 // deployed species and let a new bank invalidate its own URL.
 const motions={}
 mkdirSync(resolve(dir,'assets/motions'),{recursive:true})
 for(const [id,{path}] of Object.entries(models)){
  const file=path.replace('assets/models/','assets/motions/')
  const source=readFileSync(file,'utf8')
  const match=/^document\.currentScript\.motion="([A-Za-z0-9+/=]+)";\s*$/.exec(source)
  assert.ok(match,'Invalid field motions for '+id)
  const data=Buffer.from(match[1],'base64')
  motions[id]=createHash('sha256').update(data).digest('hex').slice(0,16)
  writeFileSync(resolve(dir,file.replace('.js','.bin')),data)
 }
 // Serve only compressed audio on the site. The script envelope is
 // for the local file build and costs a third more bytes on the wire.
 for(const [key,t] of Object.entries(recordings)){
  const script=readFileSync('assets/music/'+key+'.js','utf8')
  const match=/^document\.currentScript\.audio="([A-Za-z0-9+/=]+)";\s*$/.exec(script)
  assert.ok(match,'Invalid recording '+key)
  const data=Buffer.from(match[1],'base64')
  assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),t.hash,key)
  writeFileSync(resolve(dir,'assets/music',key+'.mp3'),data)
 }
 // Retire only generated variant files from earlier deployments.
 for(const key of Object.keys(variants)){
  assert.ok(/^\d+$/.test(key)&&Number(key)>151)
  rmSync(resolve(dir,'assets/models',key+'.bin'),{force:true})
 }
 rmSync(resolve(dir,'assets/forms.webp'),{force:true})
 for(const file of retiredBackdrops)rmSync(resolve(dir,'assets',file),{force:true})
 for(const name of files){
  if(name.startsWith('assets/motions/')||name.startsWith('assets/models/')||name.startsWith('assets/music/')||name==='assets/game.js'||name==='assets/manifest.json')continue
  copyFileSync(name,resolve(dir,name))
 }
 // Give scripts, CSS and preload requests the same image URL. Browsers
 // can still have the pre-Kanto atlas and dialogue sheets in their cache.
 const images={}
 for(const path of files)if(/^assets\/[\w-]+\.webp$/.test(path)){
  images[path.slice(7)]=createHash('sha256').update(readFileSync(resolve(dir,path))).digest('hex').slice(0,16)
 }
 const css=resolve(dir,'assets/game.css')
 writeFileSync(css,readFileSync(css,'utf8').replace(/url\((["']?)([\w-]+\.webp)\1\)/g,(_,quote,name)=>{
  assert.ok(images[name],'Unknown background '+name)
  return 'url('+quote+name+'?v='+images[name]+quote+')'
 }))
 await build({entryPoints:{game:'src/app.js'},outdir:resolve(dir,'assets'),bundle:true,define:{__HOSTED__:'true',__ART_VERSIONS__:JSON.stringify(images),__MOTION_VERSIONS__:JSON.stringify(motions)},format:'iife',target:'es2022',minify:true,legalComments:'none'})
 // Each release asks for the precise browser bundle it was built with.
 // Keep the disk filenames stable for offline play and recovery.
 const html=resolve(dir,'index.html')
 const entry=readFileSync(html,'utf8').replace(/assets\/game\.(?:js|css)(?=")/g,asset=>{
  const digest=createHash('sha256').update(readFileSync(resolve(dir,asset))).digest('hex').slice(0,16)
  return asset+'?v='+digest
 })
 assert.equal(entry.match(/assets\/game\.(?:js|css)\?v=[0-9a-f]{16}/g)?.length,2)
 writeFileSync(html,entry)
 let samples=0,maxAngle=0
 for(const [k,record] of Object.entries(models)){
  const {binary,poses,worst}=hostedModel(k,record.path)
  samples+=poses;maxAngle=Math.max(maxAngle,worst)
  record.path=record.path.replace(/\.js$/,'.bin');record.bytes=binary.length
  writeFileSync(resolve(dir,record.path),binary)
 }
 writeFileSync(resolve(dir,'assets/manifest.json'),JSON.stringify(models))
 const ok=staticFiles(dir)
 const list=readdirSync(dir,{recursive:true,withFileTypes:true}).filter(v=>v.isFile())
 assert.equal(list.length,ok.size)
 const bytes=[...ok].reduce((n,file)=>n+statSync(resolve(dir,file)).size,0)
 const initial=[25,4,7,1,19,16,133].reduce((n,id)=>n+models[id].bytes,0)
 console.log({files:ok.size,models:Object.keys(models).length,bytes,initial,samples,maxAngle})
 if(worker){
  await build({entryPoints:['server/save-links.js'],outfile:resolve(site,'dist/server/index.js'),bundle:true,format:'esm',target:'es2022'})
  mkdirSync(resolve(site,'drizzle'),{recursive:true})
  for(const file of readdirSync('server/drizzle')){
   const source=resolve('server/drizzle',file),out=resolve(site,'drizzle',file)
   if(existsSync(out))assert.ok(readFileSync(source).equals(readFileSync(out)),'Existing migration changed '+file)
   else copyFileSync(source,out)
  }
  if(existsSync(hosting)){
   mkdirSync(resolve(site,'dist/.openai'),{recursive:true})
   copyFileSync(hosting,resolve(site,'dist/.openai/hosting.json'))
  }
 }
}

