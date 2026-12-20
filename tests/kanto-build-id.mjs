// Two runs on the same terrain can still have different combat or AI.
// Follow the import graph so a change anywhere the simulation can reach
// starts a fresh set of results, including after changing the test pilot.
import {buildSync} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {version} from 'node:process'

const entry='tests/kanto-champions.mjs'
const sha=data=>createHash('sha256').update(data).digest('hex')
export function journeyBuild(){
 const {metafile}=buildSync({entryPoints:[entry],external:["esbuild"],bundle:true,platform:'node',write:false,metafile:true})
 const inputs=Object.keys(metafile.inputs).sort()
 const files={}
 for(const path of inputs){
  // This resolver only assigns the storage directory to the run.
  if(path==='tests/journey-evidence.mjs'||path==='tests/kanto-build-id.mjs')continue
  files[path]=sha(readFileSync(path,'utf8').replaceAll('\r\n','\n'))
 }
 const release=JSON.parse(readFileSync('package.json','utf8')).version
 const evidence={release,node:version,files}
 return {...evidence,id:sha(JSON.stringify(evidence)).slice(0,16)}
}
