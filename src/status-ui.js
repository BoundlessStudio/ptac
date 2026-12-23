import {ico,esc} from './icons.js'
import {changes,conditionName,turnsText,statKeys,stageToken,stageLabel,statRule} from './battle-stats.js'
import {statusText} from './rules.js'

// Use the same pictures above a partner and in the two places that
// explain it. Show the most urgent conditions first in a crowded battle.
const symbols={
 slowSmoke:['ChevronsDown','#e9beff'],wingedBoots:['ChevronsUp','#ffc477'],fluffyTail:['Lock','#ffcda1'],sirenSong:['Crosshair','#ffe590'],fullHeal:['ShieldCheck','#a3efa1'],
 recharge:['Hourglass','#ffcd73'],
 sleep:['Moon','#c1bfff'],paralysis:['Zap','#ffdb78'],flinch:['TriangleAlert','#ffa473'],toxic:['FlaskRound','#fdadfb'],poison:['FlaskRound','#eda4ff'],burn:['Flame','#ff9d70'],
 pursuit:['Crosshair','#ffa599'],bind:['Lock','#ffa599'],seed:['Leaf','#fea3a8'],grounded:['ArrowDown','#ffc477'],confusion:['CircleHelp','#faabff'],snare:['Lock','#f9bd86'],slow:['ChevronsDown','#f9bd86'],
 haste:['ChevronsUp','#95e7fa'],help:['BicepsFlexed','#ffdb78'],aquaRing:['HeartPulse','#a3efa1'],ingrain:['Leaf','#a3efa1'],
 reflect:['ShieldHalf','#91d4ff'],screen:['Shield','#e1bdff'],protect:['ShieldCheck','#a3efa1'],veil:['EyeOff','#b9beff'],alert:['Eye','#8fe9d4'],guard:['Shield','#96e9ff']
}
for(const [k,{up}] of Object.entries(changes))symbols[k]??=up?['ChevronsUp','#95e7fa']:['ChevronsDown','#f9bd86']
const picture=Object.fromEntries(Object.entries(symbols).map(([k,[icon,color]])=>[k,'<i class="condition-icon" data-condition="'+k+'" style="color:'+color+'">'+ico(icon,14)+'</i>']))
const title=(k,n)=>changes[k]?stageLabel(changes[k].stat,n):conditionName(k)+' · '+(k==='recharge'?'skips next turn':turnsText(n))
// The party list, PC and Center describe lasting conditions in the same
// terms as battle. A fainted partner needs a Revive even if also poisoned.
export function fieldStatus(m){
 if(m.condition===0)return 'Fainted'
 return Object.entries(m.fieldAilments||{}).map(([k,n])=>title(k,n)).join(', ')
}
function readings(v){
 if(!v.stages)return v.status
 const result={...v.status}
 for(const key of statKeys){
  const value=v.stages[key]
  if(value)result[stageToken(key,value)]=value
 }
 return result
}
export function conditionMarks(v){
 const values=readings(v),keys=Object.keys(symbols).filter(k=>values[k])
 if(!keys.length)return ''
 // Group equal-looking arrows by their actual stat name. A poison tick
 // must not disappear behind a count while three boosts are active.
 const desc=keys.map(k=>title(k,values[k])).join(', ')+'. Inspect this Pokémon for effects and duration.'
 const marks=keys.map(k=>changes[k]?'<i class="condition-icon condition-stat" data-condition="'+k+'" style="color:'+symbols[k][1]+'">'+stageLabel(changes[k].stat,values[k],true).replace(' ','')+'</i>':picture[k])
 return '<span class="condition-strip" role="img" aria-label="'+esc(desc)+'" title="'+esc(desc)+'">'+marks.join('')+'</span>'
}
export function conditionTags(v){
 const values=readings(v)
 return Object.keys(values).map(k=>'<span class="condition-tag" tabindex="0" data-tip="'+esc(statusText[k]||k)+'">'+(picture[k]||'')+esc(title(k,values[k]))+'</span>').join('')
}
export function conditionDetails(v){
 const values=readings(v)
 return Object.keys(values).map(k=>'<p class="condition-detail">'+(picture[k]||'')+'<b>'+esc(title(k,values[k]))+'</b> · '+esc(changes[k]?statusText[k].replace(' '+statRule,''):statusText[k]||'')+'</p>').join('')+
  (v.stages?'<p class="stage-note">'+statRule+' Haze resets everyone’s stat changes. Clear Smog resets one Pokémon on a direct hit.</p>':'')
}

