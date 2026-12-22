import {active,actions,effectiveness,exposure,hasFieldSpace,itemMove,medicinePlan,movement,reviveTarget,validTarget,where} from '../combat.js'

// Being out of range or short of energy is temporary. A full team with no
// answer to an immunity needs a different move, often on a fallen partner.
// Only advise a recovery the current actor can complete during this turn.
export function coverageRescue(b,u){
 if(!b?.units||!u||u.side||u.npc||u.reserve||!u.hp||u.status?.recharge||b.end||b.replacement||
    b.lesson!=null||b.practice||b.wave||!b.bag?.Revive||!['boss','duel','defeat'].includes(b.objective)||active(b)!==u)return
 const foes=b.units.filter(v=>v.side&&v.hp&&!v.left&&!v.reserve)
 if(foes.length!==1||b.casts?.length)return
 const [foe]=foes
 const party=b.units.filter(v=>!v.side&&!v.left)
 const answers=v=>actions(v,b).filter(m=>m.p>0&&m.c<=v.cap&&effectiveness(m,foe))
 if(party.some(v=>v.hp&&(answers(v).length||v.moves.includes('Transform'))))return
 const m=itemMove('Revive'),picks=[]
 for(const partner of party){
  if(partner.hp||partner.npc)continue
  for(const hit of answers(partner)){
   const strength=effectiveness(hit,foe)*hit.p
   picks.push({partner,hit,strength})
  }
 }
 const origins=[u.i]
 if(!u.moved)origins.push(...movement(b,u).keys())
 for(const {partner,hit} of picks.sort((a,z)=>z.strength-a.strength)){
  const text=foe.name+' is immune to your team’s remaining attacks. '+partner.name+' can hit it with '+hit.name+'. '
  const plan=medicinePlan(b,partner.uid,m.name)
  const t=where(b,partner)
  // Prefer returning to the field this turn when a short walk allows it.
  if(hasFieldSpace(b,u.side)&&reviveTarget(b,u,t,partner.uid))for(const i of origins){
   const tile=b.tiles[i]
   if(i===t.i||!validTarget(b,u,m,t,tile)||i!==u.i&&exposure(b,u,tile).scorch)continue
   const start=i===u.i?'Use':'Move within three tiles of '+partner.name+' and use'
   return {action:{i,m,target:t.i,passenger:partner.uid},text:text+start+' a Revive from the Bag on '+partner.name+'.'}
  }
  if(plan)return {action:{i:u.i,m,inBall:partner.uid},text:text+'Open the Bag, choose Revive and select '+partner.name+'. It will recover in its Poké Ball.'}
 }
}
