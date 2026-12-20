import {active,unit,actions} from './combat.js'
import {moves} from './rules.js'
import {color} from './rules.js'
import {teamPlays,followThrough} from './teamwork.js'
import {preview,needsWarning} from './planning.js'
import {artFace,esc,btn,ico} from './icons.js'

const detail={
 defenseDown:'against lowered Defense',
 spDefenseDown:'against lowered Sp. Def',
 water:'through the water',
 sun:'without charging in the sun',
 power:'with extra power',
 weather:'with a weather boost'
}
export function describePlay(b,play){
 const who=play.targets.slice(0,2).map(uid=>esc(unit(b,uid)?.name||'a new arrival')).join(' and ')+(play.targets.length>2?' and '+(play.targets.length-2)+' more':'')
 return esc(play.name)+' can use '+esc(play.move)+' on '+who+' '+detail[play.bonus]+'.'
}
function reply(play){
 if(play.bonus==='defenseDown'||play.bonus==='spDefenseDown')return 'Switch to clear the drop, guard or move out of range.'
 if(play.bonus==='water')return 'Move off the connected water, freeze a crossing or switch.'
 if(play.bonus==='power')return 'Switch to a resistant partner or get out of range.'
 return 'Change the weather, switch or move out of range.'
}
export function assistance(b){
 const u=active(b)
 const choices=teamPlays(b)
 const imminent=choices.find(p=>p.uid===u.uid)||choices.find(p=>unit(b,p.uid).side!==u.side)||choices[0]
 if(!imminent)return
 return {offer:imminent,foe:unit(b,imminent.uid).side!==u.side}
}
export function teamNote(b){
 const play=assistance(b)
 if(!play)return ''
 const {offer:q,foe}=play,v=unit(b,q.uid),now=active(b)===v
 const first=unit(b,q.by),tone=color(moves[q.move].type)
 const open=now?btn('followMove',ico('Target',15)+'Preview '+esc(q.move),'secondary'):''
 return `<aside class="team-note ${foe?'opposed':''}" style="--team-tone:${tone}">
 <div class="assist-pair">${artFace(first,32)}${ico('ChevronRight',13)}${artFace(v,32)}</div>
 <div><b>${foe?'Watch for ':'After '}${esc(foe?q.move:q.first)}</b>
 <small>${foe?esc(first.name)+' used '+esc(q.first)+'. ':''}${describePlay(b,q)}</small>
 ${foe?'<small>'+reply(q)+'</small>':open}</div></aside>`
}
export function showFollowMove(app){
 if(app.page!=='orders'||!app.player()||app.guiding())return
 const b=app.b,u=active(b),q=followThrough(b,u)
 if(!q)return
 const m=actions(u,b).find(m=>m.name===q.move),t=b.tiles[q.i]
 const p=m&&preview(b,u,m,t)
 if(!p||needsWarning(p))return app.toast('The field changed. Check your target again.')
 app.close();app.back='skills';app.select('aim',m)
 app.target=app.kbd=q.i;app.redraw()
}

