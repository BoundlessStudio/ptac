import {test} from 'node:test'
import assert from 'node:assert/strict'
import {preview,staticFiles} from '../tools/server.mjs'
import {existsSync} from 'node:fs'
test('Local preview serves exactly the packaged runtime and leaves all project sources private',async t=>{
 for(const p of staticFiles())assert.ok(existsSync(p),p)
 const server=await preview()
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port+'/'
 for(const path of ['','assets/crest.svg','assets/models/001.js','assets/manifest.json']){
  const file=await fetch(url+path)
  assert.equal(file.status,200)
  assert.ok(file.headers.get('content-type'))
  assert.ok((await file.arrayBuffer()).byteLength>0)
  assert.equal((await fetch(url+path,{headers:{'If-None-Match':file.headers.get('etag')}})).status,304)
 }
 const manifest=await (await fetch(url+'assets/manifest.json')).json()
 assert.equal(Object.keys(manifest).length,151)
 assert.ok(Object.values(manifest).every(m=>!m.variants))
 for(const path of ['assets/models/651.js','assets/models/2511.js','assets/forms.webp','Gen1/','src/app.js','assets/%2e%2e/package.json','.work/sim.log','tools/export.py','package-lock.json']){
  assert.equal((await fetch(url+path)).status,404)
 }
 assert.equal((await fetch(url,{method:'POST'})).status,405)
})

