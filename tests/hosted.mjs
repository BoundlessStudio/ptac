import {readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {recordings} from '../src/music/recordings.js'
import {staticFiles,preview,publicFiles} from '../tools/server.mjs'
import {createHash} from 'node:crypto'
const root=publicFiles(resolve(process.argv[2]||process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist'))
const banks=JSON.parse(readFileSync('tools/action-sources.json'))
const {decodeMotions}=await import('../src/motion-library.js')
const manifest=JSON.parse(readFileSync(resolve(root,'assets/manifest.json')))
const expected=staticFiles(root)
const actual=readdirSync(root,{recursive:true,withFileTypes:true}).filter(n=>n.isFile())
assert.equal(actual.length,expected.size)
const server=await preview(root)
const prefix='http://127.0.0.1:'+server.address().port+'/'
const sha=createHash('sha256')
const css=readFileSync(resolve(root,'assets/game.css'),'utf8')
const art=Array.from(css.matchAll(/url\((["']?)([\w-]+\.webp)([^"')]*?)\1\)/g))
assert.ok(art.length>=5)
for(const [,,file,suffix] of art){
 const digest=createHash('sha256').update(readFileSync(resolve(root,'assets',file))).digest('hex').slice(0,16)
 assert.equal(suffix,'?v='+digest,file)
}
const total=Object.values(manifest).length
assert.equal(total,151)
assert.ok(Object.values(manifest).every(m=>!m.variants))
assert.equal(actual.filter(m=>m.name.endsWith('.bin')).length,2*total)
for(const group of ['models','motions']){
 assert.equal([...expected].filter(k=>k.startsWith('assets/'+group+'/')&&k.endsWith('.bin')).length,total)
}
try{
 for(const name of [...expected].sort()){
  const file=readFileSync(resolve(root,name))
  sha.update(name).update(file)
  assert.ok(file.length>0)
  const response=await fetch(prefix+name)
  assert.equal(response.status,200,name)
  assert.ok(file.equals(Buffer.from(await response.arrayBuffer())),name)
  if(name.endsWith('.mp3')){
   const key=name.split('/').at(-1).slice(0,-4)
   assert.equal(response.headers.get('content-type'),'audio/mpeg')
   assert.equal(createHash('sha256').update(file).digest('hex').slice(0,16),recordings[key].hash)
  }
  if(!name.endsWith('.bin'))continue
  const key=Number(name.split('/').at(-1).split('.')[0])
  if(name.startsWith('assets/motions/')){
   const row=banks[key]
   assert.equal(row.bytes,file.length)
   assert.equal(row.file.replace('.js','.bin'),name)
   assert.deepEqual(decodeMotions(key,gunzipSync(file)).map(c=>c.name),Object.keys(row.sources))
   continue
  }
  const record=manifest[key]
  assert.equal(record.bytes,file.length)
  assert.equal(record.path,name)
  const b=gunzipSync(file)
  assert.equal(b.toString('ascii',0,4),'glTF')
  assert.equal(b.readUInt32LE(8),b.length)
  const end=20+b.readUInt32LE(12)
  const d=JSON.parse(b.toString('utf8',20,end))
  assert.equal(d.extras.dex,record.dex)
  assert.equal(d.skins[0].joints.length,record.rig)
  assert.equal(end+8+d.buffers[0].byteLength,b.length)
  for(const v of d.bufferViews)assert.ok(v.byteOffset+v.byteLength<=d.buffers[0].byteLength)
  for(const a of d.animations)for(const c of a.channels){
   const output=d.accessors[a.samplers[c.sampler].output]
   if(c.target.path==='rotation')assert.ok(output.normalized&&output.componentType===5122)
   else assert.equal(output.componentType,5126)
  }
 }
 console.log('Checked',expected.size,'site files over HTTP, including',total,'models and their field animations. Build digest',sha.digest('hex'))
}finally{server.close()}

