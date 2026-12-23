// Compare this release with its public, unauthenticated files. Also check
// every URL used by the old alternate models so a stale copy can't ship.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {staticFiles,publicFiles} from '../tools/server.mjs'
import {variants} from '../src/variants.js'
const url=new URL(process.argv[2]||'https://ptac.rgbknights.com/')
const root=publicFiles(resolve(process.env.TACTICS_SITE_DIR||'sites/legends-of-the-wild','dist'))
const paths=[...staticFiles(root)].sort()
const retired=['assets/forms.webp',...Object.keys(variants).map(id=>'assets/models/'+id+'.bin')]
const work=[...paths,...retired]
const digest=createHash('sha256')
for(const path of paths)digest.update(path).update(readFileSync(resolve(root,path)))
const entry=readFileSync(resolve(root,'index.html'),'utf8')
function matchesIndex(r,body){
 if(r.status!==200||r.headers.get('content-type')?.split(';')[0]!=='text/html')return false
 // The hosting edge may append its own inline script immediately before
 // the closing body tag. Require the full original document around it.
 const text=body.toString('utf8'),at=entry.lastIndexOf('</body>')
 const prefix=entry.slice(0,at),suffix=entry.slice(at)
 if(text===entry)return true
 if(!text.startsWith(prefix)||!text.endsWith(suffix))return false
 const tail=text.slice(at,-suffix.length)
 return tail.startsWith('<script>(function(){')&&tail.endsWith('})();</script>')&&tail.includes('/cdn-cgi/challenge-platform/')
}
let matches=0,absent=0,htmlFallbacks=0
const problems=[]
async function verify(){
 while(work.length){
  const path=work.shift(),unavailable=retired.includes(path)
  const target=new URL(path==='index.html'?'':path,url)
  for(let attempt=1;attempt<=3;attempt++){
   try{
    const r=await fetch(target,{signal:AbortSignal.timeout(30000)})
    const body=Buffer.from(await r.arrayBuffer())
    if(r.status>=500||r.status===429)throw Error('HTTP '+r.status)
    if(unavailable){
     if(matchesIndex(r,body))htmlFallbacks++
     else assert.ok(r.status===404||r.status===410,'unexpected HTTP '+r.status+' '+r.headers.get('content-type'))
     absent++
    }else{
     assert.equal(r.status,200)
     if(path==='index.html')assert.ok(matchesIndex(r,body),'unexpected HTML entry point')
     else assert.ok(readFileSync(resolve(root,path)).equals(body),'content differs ('+body.length+' bytes)')
     matches++
    }
    break
   }catch(e){
    if(attempt===3||e instanceof assert.AssertionError){problems.push([path,e.message]);break}
    await new Promise(r=>setTimeout(r,attempt*1500))
   }
  }
 }
}
await Promise.all([verify(),verify()])
console.log({domain:url.host,matches,absent,htmlFallbacks,digest:digest.digest('hex'),errors:problems.length,examples:problems.slice(0,5)})
assert.equal(problems.length,0)
assert.equal(matches,paths.length)
assert.equal(absent,retired.length)

