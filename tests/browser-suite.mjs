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
for(const name of names.length?names.filter(s=>s!=='http'):['opening','game-menu','registration','oak-guide','kanto-wild-ui','field-acting','field-travel','field-supplies','field-impact','catch-signals','kanto-growth-ui','kanto-surge-ui','kanto-training','kanto-jolteon','kanto-hub','kanto-city','kanto-rotation','kanto-reinforce','kanto-inbox','kanto-story-route','kanto-clock','quest-pages','editorial','editorial-context','field-words','guide-accuracy','kanto-story-dialogue','kanto-story-arena','kanto-story-followup','kanto-story-legend','gear-routes','contact-requests','contact-voices','call-frequency','notice-guidance','wild-moments','kanto-habitat','wild-levels','kanto-mouse','ask-oak','oak-drills','oak-forest','trainer','centre','pc','pc-safety','profile-nav','switch-portraits','partner-portraits','party-health','after-battle','battle-report','battle-decisions','identity-ui','stage-ui','hunt-pair','defenders','closing-round','matchups','rival-retry','opponent','guidance','move-reminder','indigo-plan','misty-advice','viridian-weather','cerulean-route','victory-gear','league-advice','league-dragon','mart','item-expansion','berries','berry-forecast','wild-practice','poke-balls','wild-return','first-return','expedition-actions','guardian-recruit','battle-party','replacements','switch-preview','party-medicine','auto-replace','auto-catch','rescue','status-icons','cries','encounter-calls','teamwork','move-taps','combat-ui','charge-replies','fort','movement','tower-flow','tower-entry','round-party','open-camera','title-layout','music','audio-channels','finale','open','browser','journey','edge-hover','dialog-focus','accessibility','league-run','kanto-choices','kanto-discoveries','kanto-milestones','investigation','gym-guide','team','modes','editor','save','capacity','slot-races','save-identity','reset','storage','layout','phone-field','phone-lifecycle','graphics-recovery','forecast-links','lesson','camera','support','forms','effects','tactics','guard','formation','gate-opening','field-guide','field-party','bag','rest','feedback','type-growth','evolution','trails','tracked','positions','orders','turn-timing','recharge','transform','traversal','objective-ui','artwork','portrait-scale','kanto-scenes','field-lines','map-controls','map-filters','atlas-targets','sightline','selection-fade','aim-overlap','terrain-fx','impact-timing','combat-guide','skills','signatures','pokedex-goals','shiny','displacement'])await check(name)
if(failures.length)throw new AggregateError(failures,failures.map(f=>f.message).join(', '))
console.log('Browser checks passed.')

