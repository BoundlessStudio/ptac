import {board} from './boards.js'
import {active,validTarget,alive} from './combat.js'
import {moves} from './rules.js'
import {btn,ico} from './icons.js'

// Only the initial positions and starting order are fixed. All forecasts,
// terrain edits and hit calculations run through the ordinary battle engine.
export const riverSteps=[
 [9,'Surf',51,'Flood the bank','Send Surf across the river. Water will pool around Snorlax and flow down to the river.'],
 [25,'Thunder Shock',59,'Charge the current','Aim at the near edge of the water. The river now connects Pikachu to both opponents.'],
 [131,'Ferry',61,'Cross together','Lapras can carry a teammate standing beside it. Take Pikachu across and look for its landing tile.'],
 [3,'Vine Wall',39,'Close the bridge','You control both sides here. Grow a wall in front of Venusaur to block the crossing.'],
 [6,'Flamethrower',39,'Clear the vines','Set the new vines alight. The fire removes the wall and leaves the bridge burning.']
]
export const riverCoaching=[
 'Preview Surf on Snorlax. Look for the outline on the bank and the HP numbers above both Pokémon. You can still change your mind.',
 'Golduck resisted Water. Try Electric instead! The flooded bank lets Pikachu reach both foes from here.',
 'Check both landing tiles. A good position can be worth a turn. Lapras can ferry Pikachu because they’re side by side.',
 'Try the other side. Have Venusaur block the bridge with vines. You can protect a teammate by cutting off a route.',
 'Charizard can open the crossing again. Look at the tiles beyond the wall before you breathe fire.'
]
// Keep each explanation beside the real result, without another tutorial step.
export function riverInsight(b,p){
 if(!p||!currentStep(b))return ''
 const duck=p.rows.find(r=>b.units.some(v=>v.uid===r.uid&&v.id===55))
 switch(b.lesson){
  case 0:return duck?'Golduck resists Water. ×'+duck.mult+' halves the damage, so it loses only '+(-duck.delta)+' HP. Surf also floods the bank.':'The highlighted tiles show where Surf will reach.'
  case 1:return duck?'Golduck now loses '+(-duck.delta)+' HP. Electric is super effective (×'+duck.mult+'), and wet targets take 15% more.':'Electricity travels across the connected water.'
  case 2:return 'Check where each Pokémon lands. On your own turns, preview a blue tile to see its cost and who can hit you.'
  case 3:return 'The vines block movement and shots. You can also protect an escort by standing beside it. A shield shows how much damage you prevent.'
  case 4:return 'Fire clears dry vines but leaves flames behind. Watch for red warnings when an attack would hit a teammate.'
  default:return ''
 }
}
export function riverMap(){
 const map=board(0)
 map.starts=[[47,58,57,37],[29,51,62,42]]
 map.name='Route 1 crossing'
 return map
}
export const riverOrder=riverSteps.map(s=>s[0])
export function currentStep(b){
 if(!b?.practice||b.lesson==null)return
 const step=riverSteps[b.lesson]
 if(!step||active(b)?.id!==step[0])return
 return step
}
export function stepHUD(app){
 const step=currentStep(app.b)
 if(!step||app.acting||app.mode==='aim')return ''
 const [id,move,i,title,tip]=step
 const u=active(app.b)
 const preview=validTarget(app.b,u,moves[move],app.b.tiles[i])
 return `<div class="lesson panel">
 <h3>${ico('Waves',17)} ${app.b.lesson+1}/5 · ${title}</h3>
 <p>${tip}</p><div class="row">${btn(preview?'lessonAim':'move',preview?'Preview '+move:'Undo move','mini')}
 ${btn('lessonEnd','Free play','plain')}</div></div>`
}
export function progressLesson(b,u,events){
 if(b.lesson==null||b.lesson>=riverSteps.length||u.moved&&!b.end)return
 const [id,move,index]=riverSteps[b.lesson]
 const cast=events.find(ev=>ev.uid===u.uid&&ev.type==='cast')
 if(u.id===id&&cast?.name===move&&cast.to===index)b.lesson++
 else delete b.lesson
}
export function takeTurn(b,uid){
 const u=alive(b).find(v=>v.uid===uid&&!v.npc)
 if(!b.practice||b.end||!u)return false
 const was=active(b)
 delete b.lesson
 if(u.side)b.manual=true
 if(u!==was){was.at=b.time+Math.max(1,Math.round(9500/was.speed));delete was.undo;was.moved=false}
 b.cur=uid;u.at=b.time;u.moved=false;delete u.undo
 delete u.status.guard;delete u.status.sleep;delete u.status.flinch;delete u.status.paralysis
 u.energy=u.cap
 return true
}

