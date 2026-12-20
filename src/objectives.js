// Shared rules for the battle engine, forecast, trainer decisions and HUD.
import {dist,valid} from './boards.js'
import {barriers,layerHP} from './barriers.js'
import {species} from './roster.js'

export const timed=b=>['guard','block','survive'].includes(b.objective)
// A card may give an escape fewer than five rounds. A longer card limit
// never extends a defense. Tied attacks land after the round boundary.
export const roundLimit=q=>timed(q)?5:Math.min(q.community?.limit??q.limit??48,q.objective==='escape'?5:48)
export const finalTick=b=>b.nextRound+(roundLimit(b)-b.round)*105
export const battleRounds=b=>b.end==='win'&&(timed(b)||b.objective==='control')?Math.max(1,b.round-1):Math.min(b.round,roundLimit(b))
export function victoryDetail(b,ctx={}){
 const rounds=battleRounds(b)
 const boss=b.objective==='boss'&&b.units.find(u=>u.uid===b.mark)
 const partner=b.objective==='escort'&&travelPartner(b)
 const result={
  boss:boss&&(b.mode==='Legendary'?'Earned '+species[boss.id].name+'’s '+(b.firstEdict?'trust':'respect'):'Defeated '+boss.name),
  duel:b.tutorial?b.reason:ctx.league===4?ctx.rematch?'Title defended':'Kanto Champion':
   ctx.league!=null?'Elite Four · '+(ctx.league+1)+' / 4':'Won the Trainer battle',
  defeat:b.wild?'Wild encounter complete':'Opposing team defeated',
  capture:'Caught the marked Pokémon',
  siege:barriers[b.barrier]?.result||'Beacon disabled',
  escort:partner&&partner.name+' reached safety',
  rescue:b.rescue?.uid?species[b.rescue.id].name+' brought home':'Pokémon rescued',
  sneak:b.progress?'Crossed before the third alarm':'Crossed undetected',
  escape:'Reached the exit',
  guard:'Beacon protected · '+b.goalHP+'/'+b.goalMax+' HP',
  survive:'Your team held out',
  block:'Gate defended',
  control:'Banner secured'
 }[b.objective]||b.reason||'Victory'
 return result+' · '+rounds+(rounds===1?' round':' rounds')
}
export const missionUnit=u=>u.hp>0&&!u.reserve&&!u.side&&!u.npc&&!u.escort
export const gate=b=>b.tiles[b.goal]
export const escorting=b=>b.objective==='escort'||!!b.rescue?.uid
export const travelPartner=b=>b.units.find(u=>u.escort)
export const occupies=(b,u,t)=>!!t&&!!u.hp&&!u.reserve&&u.i===t.i
export function shieldTiles(b){
 const traveler=escorting(b)&&travelPartner(b)
 const target=traveler?.hp?b.tiles[traveler.i]:b.objective==='guard'&&b.goalHP?gate(b):null
 if(!b.fieldLimit||!target)return []
 return b.tiles.filter(t=>t.i!==b.goal&&valid(t)&&dist(t,target)===1&&!b.units.some(v=>occupies(b,v,t)))
}
export function bannerZone(b){
 if(b.objective!=='control')return []
 return b.tiles.filter(t=>t.kind!=='void'&&dist(t,gate(b))<=1)
}
export function bannerState(b){
 const zone=bannerZone(b)
 const present=b.units.filter(u=>u.hp&&zone.some(t=>occupies(b,u,t)))
 const held=present.some(missionUnit),opposed=present.some(u=>u.side)
 return {zone,held,opposed,secure:held&&!opposed,
  text:held&&opposed?'Contested':held?'Holding':opposed?'Enemy control':'Unclaimed'}
}
// A single, fixed square is announced before the turn. It does not jump
// elsewhere when the player blocks it, changes the terrain or reloads.
export function reinforcement(b){
 const round=b.round+1
 if(!timed(b)&&b.objective!=='control'||round>(b.objective==='control'?3:5))return
 const roster=b.units.filter(v=>v.side&&v.index!=null&&!v.npc)
 if(!roster.length)return
 const source=roster[(b.id+round-2)%roster.length]
 const id=source.id
 const anchor=gate(b)||{x:Math.floor(b.w/2),z:Math.floor(b.h/2)}
 const fromNorth=(round+b.id)%2===0
 const lane=b.objective==='survive'&&round%2===0?1:b.objective==='control'?b.w-3:b.w-2
 const target={x:lane,z:fromNorth?1:b.h-2}
 const free=p=>valid(p)&&p.i!==b.goal&&!b.units.some(v=>occupies(b,v,p))&&p.kind!=='lava'
 const choices=b.tiles.filter(free)
 const priority=p=>dist(p,target)+(dist(p,anchor)<3?7:0)
 const t=choices.sort((a,c)=>priority(a)-priority(c)||a.i-c.i)[0]
 if(t)return {id,i:t.i,round,level:source.level}
}
export function waveTiles(b,w=b.wave){
 if(!w)return []
 const t=b.tiles[w.i]
 return t?[t]:[]
}
export const waveFull=b=>!!b.fieldLimit&&b.units.filter(u=>u.side&&u.hp>0&&!u.reserve).length>=(b.wild?3:b.fieldLimit)
export function waveBlocked(b,w=b.wave){
 if(!w)return false
 if(waveFull(b))return true
 const cells=waveTiles(b,w)
 return cells.length!==1||cells.some(t=>t.kind==='void'||t.prop&&!(t.duration===1&&w.round>b.round)||t.kind==='lava'||t.i===b.goal||b.units.some(v=>occupies(b,v,t)))
}
export function waveNote(b){
 if(!b.wave)return ''
 const name=species[b.wave.id].name
 return name+(waveFull(b)?' · line full':waveBlocked(b)?' blocked':' arriving')+' · '+(b.nextRound-b.time)+' ticks'
}
export function canRally(b){
 return !b.end&&!b.replacement&&!b.casts.length&&!b.units.some(v=>v.side&&v.hp>0)&&
  (timed(b)||b.objective==='control'&&bannerState(b).secure||escorting(b)&&travelPartner(b)?.hp>0)
}
export function progressText(b){
 if(b.objective==='control')return b.progress+'/3'
 if(b.objective==='sneak')return b.progress+'/3'
 if(b.objective==='guard')return Math.max(0,b.goalHP)+' HP · '+Math.min(5,b.round-1)+'/5'
 if(b.goalMax)return layerHP(b)+' HP'
 if(timed(b))return Math.min(5,b.round-1)+'/5'
 if(b.rescue&&!b.rescue.uid)return '1 / 2'
 if(escorting(b))return (travelPartner(b)?.hp||0)+' HP'
 if(b.objective==='defeat')return b.units.filter(f=>f.side&&f.hp).length+' left'
 return ''
}
