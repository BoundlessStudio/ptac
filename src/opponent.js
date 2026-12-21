import {actionRestriction,active,actions,affordable,affected,ballChoices,effectiveness,footprint,itemMove,targets,tooLate,where} from './combat.js'
import {preview,needsWarning} from './planning.js'
import {canCompare,planPositions,steppingFields} from './positions.js'
import {dist} from './boards.js'
import {canCopy} from './transform.js'

// Pick a legal aim for each move. Keep the exact tile for the confirmation
// screen. A ring, burst, chain or water tile can hit an opponent even when
// aiming at its portrait directly would be impossible.
function aim(b,u,v,m,preferred){
 const body=footprint(b,v)
 const options=[]
 for(const t of targets(b,u,m)){
  if(!affected(b,u,m,t).includes(v))continue
  const impact=preview(b,u,m,t,null,v.uid)
  const hit=impact?.rows.find(r=>r.uid===v.uid)
  if(!hit)continue
  const risk=needsWarning(impact)
  const direct=body.includes(t)
  options.push({aim:t.i,hit,risk,impact,direct,d:dist(t,where(b,u))})
 }
 // A straight shot at the selected tile is familiar. Prefer a different
 // aim when it would spare an ally, the beacon, or a special wild target.
 options.sort((a,c)=>Number(a.risk)-Number(c.risk)||Number(!!c.hit.interrupted)-Number(!!a.hit.interrupted)||Number(c.direct)-Number(a.direct)||
   Number(c.aim===preferred)-Number(a.aim===preferred)||a.d-c.d||a.aim-c.aim)
 return options[0]
}

export function compareOpponent(b,v,preferred=v?.i,includeWalk=true){
 const u=active(b)
 if(!u?.hp||!v?.hp||v.side===u.side||v.reserve||b.end||b.lesson!=null)return
 let steps
 function row(m){
  const base={m,mult:effectiveness(m,v),catchTarget:!u.side&&b.objective==='capture'&&v.uid===b.mark}
  const reason=actionRestriction(b,u,m)
  if(reason)return {...base,blocked:reason}
  if(m.effect==='copy'&&!canCopy(u,v))return {...base,blocked:'Can’t copy this form'}
  if(tooLate(b,m))return {...base,blocked:'Too late this battle'}
  if(!affordable(u,m))return {...base,blocked:'Need '+(m.c-u.energy)+' more EP'}
  if(m.effect==='haze')return {...base,support:'Reset both teams'}
  if(m.effect==='wish')return {...base,support:'Choose a tile'}
  if(m.target==='ally'||m.target==='empty'&&!m.p||m.effect==='weather'){
   const support=m.effect==='weather'?'Change weather':m.effect==='baton'?'Choose a reserve':
    m.target==='empty'?'Choose a tile':m.r?'Choose an ally':m.shape==='cross'?'Self and adjacent allies':'Use on self'
   return {...base,support}
  }
  const current=aim(b,u,v,m,preferred)
  if(current)return {...base,...current}
  if(includeWalk&&canCompare(b,u,m)){
   steps??=steppingFields(b,u)
   const places=planPositions(b,m,null,steps)
   if(places?.byUnit.has(v.uid))return {...base,walk:true}
   // The named foe may be out of reach while another foe or an empty
   // tile is legal. Only rule out Compare if the entire search was empty.
   return {...base,blocked:'Out of reach',noPositions:!places?.tiles.size}
  }
  return {...base,blocked:'Out of reach'}
 }
 const rows=actions(u,b).map(row)
 const wild=!u.side&&v.wild
 const ball=wild&&includeWalk?ballChoices(b,u,v)[0]:null
 return {actor:u.uid,subject:v.uid,preferred,rows,wild,ball:ball&&{...ball,...row(itemMove(ball.name))}}
}

