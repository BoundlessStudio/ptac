import {spawn} from 'node:child_process'
import {resolve} from 'node:path'
import {preview} from '../tools/server.mjs'
import assert from 'node:assert/strict'
const server=process.argv.includes('--candidate')?await preview(resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist')):null
const env={...process.env}
if(server)env.SITE_URL='http://127.0.0.1:'+server.address().port+'/'
const inputs=[...['desktop','portrait','landscape'].map(k=>['tests/community-ui.cjs',k]),...['gear','tower','editor'].map(k=>['tests/community-resume.cjs',k])]
const pending=inputs.filter(([,k])=>!process.argv.includes('--quick')||k==='desktop'||k==='editor')
const failures=[]
async function run(){
 while(pending.length){
  const [file,scenario]=pending.shift()
  const child=spawn(process.execPath,[file,scenario,...(process.argv.includes('--axe')?['--axe']:[])],{env,stdio:'inherit'})
  const code=await new Promise((done,fail)=>{child.once('error',fail);child.once('close',done)})
  if(code)failures.push(scenario)
 }
}
try{
 await Promise.all([run(),run()])
 assert.deepEqual(failures,[])
 console.log(server?'Community League on hosted candidate OK':'Community League in local build OK')
}finally{server?.close()}
