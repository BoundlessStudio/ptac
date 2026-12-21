// Every required public journey has a fixed, ordered visual contract. Keeping
// this outside the driver catches accidentally deleted steps and empty loops.
import assert from 'node:assert/strict'

const phases={
 targets:'loss hunt field compare selected',
 invite:'waiting turn end-turn ready rental won',
 care:'map before healed leader',
 relay:'tired switch rested',
 badge:'winners',
 rematch:'front flank win',
 recovery:'caught resumed',
 range:'range ember',
 town:'tour reply evolved',
 lessons:'waiting turn target resumed town ready',
 slots:'returned'
}
export const flows=Object.keys(phases)
export const defaultStarter={invite:25,lessons:4}
export const starters=[1,4,7,25]
const same={
 'rematch-front':'front','rematch-flank':'flank','recovery-caught':'caught',
 'recovery-resumed':'restored-expedition','town-tour':'tour','town-reply':'reply',
 'town-evolved':'evolved','slots-returned':'invite-ready'
}
const board=new Set('invite-turn invite-end-turn invite-rental lessons-turn lessons-target targets-field care-leader relay-tired relay-rested rematch-front rematch-flank recovery-resumed range-range range-ember'.split(' '))
export const rotating=['invite','care','badge','range']
const rotated={invite:['end-turn'],care:['map','before','healed'],badge:['winners'],range:['range','ember']}
export function checkpoints(flow,starter=defaultStarter[flow],rotate=false){
 assert.ok(phases[flow],flow)
 return phases[flow].split(' ').filter(phase=>phase!=='end-turn'||starter===25).flatMap(phase=>{
  const key=flow+'-'+phase
  const original={phase,reference:same[key]||key,board:board.has(key)}
  return rotate&&rotated[flow]?.includes(phase)?[original,{...original,phase:phase+'-rotated'}]:[original]
 })
}
export function requireCheckpoints(flow,starter,rotate,photos){
 assert.deepEqual(photos.map(({phase,reference,board})=>({phase,reference,board:!!board})),checkpoints(flow,starter,rotate),flow+' visual checkpoints')
}
