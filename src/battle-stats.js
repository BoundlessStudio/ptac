// A field unit owns one signed stage per stat. Neither the trained values
// nor the turn counters in status ever change when a stage changes.
export const statLabels={attack:'Attack',defense:'Defense',spAttack:'Sp. Atk',spDefense:'Sp. Def',speed:'Speed'}
export const statKeys=Object.keys(statLabels)
const abbreviations={attack:'Atk',defense:'Def',spAttack:'SpA',spDefense:'SpD',speed:'Spe'}
const pairs={
 attack:['attackUp','attackDown'],defense:['defenseUp','defenseDown'],
 spAttack:['spAttackUp','spAttackDown'],spDefense:['spDefenseUp','spDefenseDown'],
 speed:['haste','slow']
}
const affects={
 attack:'Changes physical damage dealt.',defense:'Changes physical damage taken.',
 spAttack:'Changes special damage dealt.',spDefense:'Changes special damage taken.',
 speed:'Changes turn recovery. Steps and queued impacts stay the same.'
}
export const statRule='Stages stack from −6 to +6. Opposite stages cancel one for one. Healing keeps them. Switching clears them unless you use Baton Pass.'
export const changes={},statText={},statGroups={}
for(const [stat,keys] of Object.entries(pairs)){
 for(const [i,key] of keys.entries()){
  const up=!i,label=statLabels[stat]+(up?' ↑':' ↓')
  changes[key]={stat,up,opposite:keys[1-i],label,short:abbreviations[stat]+(up?' ↑':' ↓')}
  statGroups[key]=[key]
  statText[key]=affects[stat]+' '+statRule
 }
}
Object.assign(statGroups,{
 calmMind:['spAttackUp','spDefenseUp'],bulkUp:['attackUp','defenseUp'],
 growth:['attackUp','spAttackUp'],dragonDance:['attackUp','haste'],
 allStats:statKeys.map(k=>pairs[k][0])
})
export const resetsStats=m=>m.effect==='haze'||m.effect==='smog'
export const altersSpeed=m=>!!m&&(resetsStats(m)||[m.effect,m.afterHit].some(effect=>statGroups[effect]?.some(k=>changes[k].stat==='speed')))
export const stageKeys=Object.keys(changes)
export const isStat=k=>Object.hasOwn(changes,k)
export const stageOf=(v,k)=>v.stages?.[k]||0
export const stageToken=(k,n)=>n?pairs[k][n<0?1:0]:undefined
export const hasStage=(v,key)=>changes[key]&&(changes[key].up?1:-1)*stageOf(v,changes[key].stat)>0
export const signedStage=n=>n>0?'+'+n:n<0?'−'+(-n):'0'
export const stageLabel=(k,n,short=false)=>(short?abbreviations:statLabels)[k]+' '+signedStage(n)
export const currentStages=v=>statKeys.filter(k=>stageOf(v,k)).map(k=>stageLabel(k,v.stages[k],true)).join(' · ')
export const stageLimit=6
export const clampStage=n=>Math.min(stageLimit,Math.max(-stageLimit,n))
const scale=n=>n>=0?(2+n)/2:2/(2-n)
export function speedRate(b,v){
 let rate=v.speed*scale(stageOf(v,'speed'))
 if(v.passive==='Chlorophyll'&&b?.weather==='Sun'||v.passive==='Swift Swim'&&b?.weather==='Rain')rate*=1.35
 if(v.status?.paralysis)rate*=.5
 return rate
}
export function battleStat(v,k,b){
 if(k==='speed')return Math.round(speedRate(b,v))
 return Math.round(v[k]*scale(stageOf(v,k)))
}
// Copy on write. Forecasts and AI probes can use shallow unit copies.
export function setStage(v,k,n){
 const next=clampStage(n)
 if(stageOf(v,k)===next)return false
 const stages={...v.stages}
 if(next)stages[k]=next
 else delete stages[k]
 if(Object.keys(stages).length)v.stages=stages
 else delete v.stages
 return true
}
export function changeStat(v,key,amount=1){
 const {stat,up}=changes[key]
 return setStage(v,stat,stageOf(v,stat)+(up?amount:-amount))
}
export function clearStats(v){delete v.stages}
export function clearFieldStats(b){for(const v of b.units)clearStats(v)}
export const stageAmount=(m,weather)=>m.effect==='growth'&&weather==='Sun'?2:m.stages
// A secondary effect is sampled per actor, activation, move and target.
// Planning the same action from another tile gives the same answer and
// never consumes a catch, weather or encounter roll.
export function stageApplies(b,u,v,m){
 if(!m.stageChance)return true
 let x=b.seed^Math.imul(u.uid,73856093)^Math.imul(v.uid,19349663)^Math.imul(u.turns,83492791)
 for(let i=0;i<m.name.length;i++)x=Math.imul(x^m.name.charCodeAt(i),16777619)
 x=Math.imul(x^(x>>>16),0x45d9f3b)
 return ((x^(x>>>16))>>>0)%100<m.stageChance
}
export function statWords(m,weather){
 const effect=m.afterHit||m.effect
 const stages=stageAmount(m,weather)
 const names=statGroups[effect].map(k=>stageLabel(changes[k].stat,changes[k].up?stages:-stages)).join(' · ')
 return (m.stageChance?m.stageChance+'% chance of ':'')+names+(effect==='growth'&&!weather?' (+2 each in sun)':'')
}
export const statSummary=q=>statLabels[q.key]+' '+q.before+(q.capped&&q.prior===q.stage?' · '+signedStage(q.stage)+' limit':
 ' → '+q.value+' ('+signedStage(q.prior)+' → '+signedStage(q.stage)+')'+(q.capped?' · limit':!q.stage?' · reset':''))+
 (q.recovered!=null?' · '+q.recovered+' after paralysis':'')
export const turnsText=n=>n+' turn'+(n===1?'':'s')
export const conditionName=k=>changes[k]?.label||({paralysis:'Paralysis · Speed −50%',flinch:'Flinched',pursuit:'Pursuit',seed:'Leech Seed',bind:'Trapped',toxic:'Badly poisoned',aquaRing:'Aqua Ring',screen:'Light Screen',help:'Helping Hand',reflect:'Reflect',grounded:'Grounded',protect:'Protected',recharge:'Recharging',slowSmoke:'Slow Smoke',sirenSong:'Siren Song',wingedBoots:'Winged Boots',fluffyTail:'Fluffy Tail',fullHeal:'Full Heal',snare:'1 step per turn'})[k]||k[0].toUpperCase()+k.slice(1)
export const shortCondition=k=>changes[k]?.short||({paralysis:'PAR',flinch:'Flinch',seed:'Seeded',bind:'Trapped',toxic:'Toxic',aquaRing:'Aqua Ring',screen:'Screen',help:'Helped',snare:'1 step'})[k]||conditionName(k)
export function changesBetween(b,v,after,field=b){
 const list=[]
 for(const key of statKeys){
  const prior=stageOf(v,key),stage=stageOf(after,key)
  const capped=field!==b&&field.events.some(e=>e.uid===v.uid&&e.capped===key)
  if(prior!==stage||capped)list.push({key,prior,stage,before:battleStat(v,key,b),value:battleStat(after,key,field),capped,token:stageToken(key,stage)})
 }
 return list
}
