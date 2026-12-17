import {ico,esc} from './icons.js'
import {changes,conditionName,turnsText} from './battle-stats.js'
import {statusText} from './rules.js'

// Use the same pictures above a partner and in the two places that
// explain it. Show the most urgent conditions first in a crowded battle.
const symbols={
 recharge:['Hourglass','#ffcd73'],
 sleep:['Moon','#c1bfff'],stun:['Zap','#ffdb78'],poison:['FlaskRound','#eda4ff'],burn:['Flame','#ff9d70'],
 marked:['Crosshair','#ffa599'],snare:['Lock','#f9bd86'],slow:['ChevronsDown','#f9bd86'],
 haste:['ChevronsUp','#95e7fa'],power:['BicepsFlexed','#ffdb78'],regen:['HeartPulse','#a3efa1'],
 shell:['ShieldHalf','#91d4ff'],veil:['EyeOff','#b9beff'],alert:['Eye','#8fe9d4'],guard:['Shield','#96e9ff']
}
for(const [k,{up}] of Object.entries(changes))symbols[k]??=up?['ChevronsUp','#95e7fa']:['ChevronsDown','#f9bd86']
const picture=Object.fromEntries(Object.entries(symbols).map(([k,[icon,color]])=>[k,'<i class="condition-icon" style="color:'+color+'">'+ico(icon,14)+'</i>']))
const title=(k,n)=>conditionName(k)+' · '+(k==='recharge'?'skips next turn':turnsText(n))
export function conditionMarks(v){
 const keys=Object.keys(symbols).filter(k=>v.status[k])
 if(!keys.length)return ''
 const desc=keys.map(k=>title(k,v.status[k])).join(', ')
 return '<span class="condition-strip" role="img" aria-label="'+esc(desc)+'">'+keys.slice(0,3).map(k=>picture[k]).join('')+(keys.length>3?'+'+(keys.length-3):'')+'</span>'
}
export function conditionTags(v){
 return Object.keys(v.status).map(k=>'<span class="condition-tag" tabindex="0" data-tip="'+esc(statusText[k]||k)+'">'+(picture[k]||'')+esc(title(k,v.status[k]))+'</span>').join('')
}
export function conditionDetails(v){
 return Object.keys(v.status).map(k=>'<p class="condition-detail">'+(picture[k]||'')+'<b>'+esc(title(k,v.status[k]))+'</b> · '+esc(statusText[k]||'')+'</p>').join('')
}

