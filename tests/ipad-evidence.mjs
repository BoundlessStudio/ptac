// File identity is separate from visual approval. A different build, an
// overwritten image or a stale set of regional samples invalidates a shard.
import assert from 'node:assert/strict'
import {hash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

export const digest=bytes=>hash('sha256',bytes)
export function candidateIdentity(root='.work/kanto/candidate/dist'){
 const hashes={}
 for(const path of ['index.html','assets/game.js','assets/game.css']){
  hashes[path]=digest(readFileSync(resolve(root,path)))
 }
 hashes.references=digest(readFileSync(new URL('./contract/2.1/ipad-regions.json',import.meta.url)))
 return hashes
}

export function requireCandidate(id,observed,expected){
 assert.deepEqual(observed,expected,id+' · wrong or missing candidate')
}
export function archivedPhoto(file,expected){
 const bytes=readFileSync(file)
 assert.ok(bytes.length,'Empty capture '+file)
 assert.equal(digest(bytes),expected,'Changed or unverified screenshot '+file)
 return bytes
}

// Preserve the original failure even if the compositor or page has stopped
// responding. Write diagnostics before attempting the potentially bad frame.
export function failureEvidence(page,dir,id){
 const start=Date.now(),history=[],pending=new Set()
 const record=(event,detail)=>history.push([Date.now()-start,event,detail])
 const path=req=>new URL(req.url()).pathname
 for(const event of ['crash','domcontentloaded','load'])page.on(event,()=>record(event))
 page.on('pageerror',e=>record('pageerror',e.message))
 page.on('request',req=>pending.add(req))
 page.on('requestfailed',req=>{pending.delete(req);record('failed',[path(req),req.failure()?.errorText])})
 page.on('requestfinished',req=>pending.delete(req))
 page.on('response',r=>{if(r.status()>=400)record('http',[path(r.request()),r.status()])})
 return async error=>{
  const report={error:error.stack||String(error),elapsed:Date.now()-start,history,pending:[...pending].map(path)}
  const write=()=>writeFileSync(resolve(dir,id+'-failure.json'),JSON.stringify(report,null,2)+'\n')
  write()
  try{
   report.screen=(await page.locator('body').innerText({timeout:5000})).slice(-1600)
  }catch(e){report.screenError=e.message}
  write()
  try{
   const bytes=await page.screenshot({scale:'css',timeout:10000})
   assert.ok(bytes.length>8,'The browser returned an empty screenshot')
   writeFileSync(resolve(dir,id+'-error.png'),bytes)
   report.image=digest(bytes)
  }catch(e){report.imageError=e.message}
  write()
 }
}
