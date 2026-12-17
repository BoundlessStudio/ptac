import {preview} from '../tools/server.mjs'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
const root=process.env.TACTICS_SITE_DIR||(process.argv.includes('--candidate')?'.work/upgrade-candidate':'sites/legends-of-the-wild')
const server=await preview(resolve(root,'dist'))
const address='http://127.0.0.1:'+server.address().port+'/'
async function run(script,args=[]){
 const proc=spawn(process.execPath,[script,...args],{stdio:'inherit',env:{...process.env,SITE_URL:address,TACTICS_SITE_DIR:resolve(root)}})
 await new Promise((ok,fail)=>{
  proc.once('error',fail)
  proc.once('close',n=>n===0?ok():fail(Error(script+' failed ('+n+')')))
 })
}
try{
 await run('tests/live.mjs',[address])
 if(process.argv.includes('--tower')){
  for(const name of ['tower-entry','tower-flow','modes','round-party'])await run('tests/'+name+'.cjs')
  await run('tests/tower-flow.cjs',['--touch'])
 }else if(process.argv.includes('--timing')){
  await run('tests/model-motion.mjs',['--hosted'])
  for(const name of ['recharge','traversal','model-anchors','sightline','turn-timing','charge-replies','fort'])await run('tests/'+name+'.cjs')
 }else if(process.argv.includes('--expeditions')){
  for(const name of ['expedition-actions','guardian-recruit','shiny','auto-replace','wild-return','tracked'])await run('tests/'+name+'.cjs')
 }else{
  await run('tests/models.cjs')
  await run('tests/guard.cjs')
  await run('tests/tracked.cjs')
 }
}finally{server.close()}

