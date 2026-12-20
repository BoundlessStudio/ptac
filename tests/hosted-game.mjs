import {preview} from '../tools/server.mjs'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
const root=process.argv.includes('--candidate')?'.work/kanto/candidate':process.env.TACTICS_SITE_DIR||'sites/legends-of-the-wild'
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
 if(process.argv.includes('--feedback')){
  for(const name of ['switch-preview','profile-nav','gear-routes','kanto-habitat','kanto-inbox','field-lines','kanto-wild-ui',
   'contact-voices','contact-requests','call-frequency','notice-guidance','wild-moments',
   'field-acting','field-travel','field-impact','catch-signals','party-health','pc-safety','status-icons','identity-ui',
   'cerulean-route','victory-gear','field-guide','move-reminder','move-taps','skills'])await run('tests/'+name+'.cjs')
 }else if(process.argv.includes('--hub')){
  for(const name of ['kanto-hub','kanto-city','kanto-rotation','kanto-reinforce','gym-guide','kanto-inbox','kanto-mouse','map-controls','map-filters','atlas-targets','kanto-wild-ui','kanto-growth-ui'])await run('tests/'+name+'.cjs')
 }else if(process.argv.includes('--art')){
  for(const name of ['artwork','portrait-scale','switch-portraits','partner-portraits','kanto-scenes','music'])await run('tests/'+name+'.cjs')
 }else if(process.argv.includes('--tower')){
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

