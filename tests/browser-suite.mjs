import {spawn} from 'node:child_process'
import {preview} from '../tools/server.mjs'
export async function run(name,base){
 console.log('Testing',name,base??'offline')
 const proc=spawn(process.execPath,['tests/'+name+'.cjs'],{stdio:'inherit',env:{...process.env,SITE_URL:base||''}})
 await new Promise((resolve,reject)=>{
  proc.once('error',reject)
  proc.once('close',(code)=>code===0?resolve():reject(new Error(name+' failed ('+code+')')))
 })
}
const names=process.argv.slice(2).filter(name=>name!=='--continue')
const failures=[]
async function check(name,base){
 try{await run(name,base)}
 catch(error){
  if(!process.argv.includes('--continue'))throw error
  failures.push(error)
  console.error(error.message)
 }
}
if(!names.length||names.includes('http')){
 const server=await preview()
 try{await check('open','http://127.0.0.1:'+server.address().port+'/')}
 finally{server.close()}
}
for(const name of names.length?names.filter(s=>s!=='http'):['opening','registration','trainer','centre','pc','switch-portraits','after-battle','defenders','closing-round','matchups','opponent','guidance','move-reminder','mart','berries','berry-forecast','wild-practice','poke-balls','wild-return','expedition-actions','guardian-recruit','battle-party','replacements','party-medicine','auto-replace','auto-catch','rescue','status-icons','cries','encounter-calls','teamwork','move-taps','combat-ui','charge-replies','fort','movement','tower-flow','tower-entry','round-party','open-camera','title-layout','music','audio-channels','finale','open','browser','journey','team','modes','editor','save','move-migration','storage','layout','phone-field','lesson','camera','support','forms','effects','tactics','guard','formation','field-guide','field-party','bag','rest','feedback','type-growth','evolution','trails','tracked','positions','orders','turn-timing','recharge','transform','traversal','objective-ui','artwork','sightline','selection-fade','aim-overlap','terrain-fx','impact-timing','skills','signatures','pokedex-goals','shiny','displacement'])await check(name)
if(failures.length)throw new AggregateError(failures,failures.map(f=>f.message).join(', '))
console.log('Browser checks passed.')

