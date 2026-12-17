// Temporary combat stats are stored as turn counters, never as edits to a
// partner's trained stats. Opposite changes cancel and repeats refresh.
export const statLabels={attack:'Attack',defense:'Defense',spAttack:'Sp. Atk',spDefense:'Sp. Def',speed:'Speed'}
const abbreviations={attack:'Atk',defense:'Def',spAttack:'SpA',spDefense:'SpD',speed:'Spe'}
const pairs={
 attack:['attackUp','attackDown'],defense:['defenseUp','defenseDown'],
 spAttack:['spAttackUp','spAttackDown'],spDefense:['spDefenseUp','spDefenseDown'],
 speed:['haste','slow']
}
const affects={
 attack:'Changes physical damage dealt.',defense:'Changes physical damage taken.',
 spAttack:'Changes special damage dealt.',spDefense:'Changes special damage taken.'
}
export const statRule='Repeating a change refreshes its duration. Opposite changes cancel. Switching resets temporary stats.'
export const changes={},statText={},statGroups={}
for(const [stat,keys] of Object.entries(pairs)){
 for(const [i,key] of keys.entries()){
  const up=!i,speed=stat==='speed',scale=speed?(up?1.35:.68):(up?1.5:2/3)
  const amount=speed?(up?'+35%':'−32%'):(up?'+50%':'−⅓')
  const label=statLabels[stat]+' '+amount
  changes[key]={stat,up,opposite:keys[1-i],scale,label,short:abbreviations[stat]+(up?' ↑':' ↓')}
  statGroups[key]=[key]
  statText[key]=speed?(up?'Raises Speed by 35%':'Lowers Speed by 32%')+' for turn recovery. Steps and queued impacts stay the same.':
   (up?'Raises ':'Lowers ')+statLabels[stat]+(up?' by 50%. ':' by one third. ')+affects[stat]
 }
}
Object.assign(statGroups,{
 calmMind:['spAttackUp','spDefenseUp'],bulkUp:['attackUp','defenseUp'],
 growth:['attackUp','spAttackUp'],dragonDance:['attackUp','haste']
})
export const altersSpeed=m=>!!m&&[m.effect,m.afterHit].some(effect=>statGroups[effect]?.some(k=>changes[k].stat==='speed'))
export const stageKeys=Object.keys(changes)
export const isStat=k=>Object.hasOwn(changes,k)
export const stageOf=(v,k)=>v.status?.[pairs[k][0]]?1:v.status?.[pairs[k][1]]?-1:0
export const speedRate=(b,v)=>{
 let rate=v.speed
 if(v.status?.haste||v.passive==='Chlorophyll'&&b?.weather==='Sun'||v.passive==='Swift swim'&&b?.weather==='Rain')rate*=changes.haste.scale
 // Old saves can contain both counters. Keep their timing until they expire.
 if(v.status?.slow)rate*=changes.slow.scale
 return rate
}
export function battleStat(v,k,b){
 if(k==='speed')return Math.round(speedRate(b,v))
 const pair=pairs[k]
 if(!pair||!v.status)return v[k]
 const modifier=v.status[pair[0]]?pair[0]:v.status[pair[1]]?pair[1]:null
 return modifier?Math.round(v[k]*changes[modifier].scale):v[k]
}
export function changeStat(v,key,turns){
 const {opposite}=changes[key]
 if(v.status[opposite]){
  delete v.status[opposite]
  delete v.status[key]
  return false
 }
 v.status[key]=Math.max(v.status[key]||0,turns)
 return true
}
export function clearStats(v){
 for(const k of stageKeys)delete v.status[k]
}
export const statWords=effect=>statGroups[effect].map(k=>changes[k].label).join(' · ')
export const statSummary=q=>statLabels[q.key]+' '+q.before+(q.turns&&q.before===q.value?' · refreshed':(' → '+q.value))+(q.turns?' for '+turnsText(q.turns):' · reset')
export const turnsText=n=>n+' turn'+(n===1?'':'s')
export const conditionName=k=>changes[k]?.label||({recharge:'Recharging',snare:'1 step per turn',power:'Damage dealt +25%',shell:'Damage taken −35%',marked:'Damage taken +20%'})[k]||k[0].toUpperCase()+k.slice(1)
export const shortCondition=k=>changes[k]?.short||({snare:'1 step',power:'Dmg ↑',shell:'Shield',marked:'Marked'})[k]||conditionName(k)
export function changesBetween(b,v,after){
 const list=[]
 for(const key in pairs){
  const before=battleStat(v,key,b),value=battleStat(after,key,b)
  const token=pairs[key].find(k=>after.status[k]>(v.status[k]||0))
  const removed=pairs[key].some(k=>v.status[k]&&!after.status[k])
  if(token||removed)list.push({key,before,value,turns:token?after.status[token]:0,token})
 }
 return list
}
