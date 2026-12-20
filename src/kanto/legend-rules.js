import {dist,near,wet,valid} from '../boards.js'

// The Tower and custom matches also use these hazards, sometimes with a
// different Pokémon. Only the encounter itself knows who is on the field.
export const bosses={
 frost:[144,'Whiteout',['nearby tiles and open water freeze','ice spreads two to three tiles from the boss and over open water'],'Snow',87],
 tide:[144,'Flash freeze',['nearby ground floods','open water freezes and ice spreads two to three tiles from the boss'],'Rain',91],
 current:[145,'Live circuit',['water spreads across part of the lowest dry ground','remaining dry ground up to height 1 floods'],'Thunder',82],
 storm:[145,'Crosswind',['the storm hits your team along the edge','the storm hits one tile in from the edge'],'Thunder',125],
 flare:[146,'Heat front',['nearby dry tiles burn','dry tiles burn two to three tiles from the boss'],'Sun',78],
 ash:[146,'Ashfall',['nearby ground sinks and burns','dry ground sinks and can turn to lava two to three tiles from the boss'],'Sandstorm',126],
 seed:[151,'Wild growth',['vines block nearby tiles where space permits','vines can grow on empty tiles two to three tiles from the boss'],'Clear',3],
 echo:[151,'Light shift',['day and night switch as the boss refills its energy','the light changes and the boss refills its energy'],'Rain',65],
 quake:[150,'Cave tremor',['nearby ground can sink and flood','ground two to three tiles from the boss can sink and flood'],'Sandstorm',94],
 mirror:[150,'Psychic rift',['nearby ground floods','fire spreads to dry tiles two to three tiles from the boss'],'Thunder',149]
}
export function guardianPhase(edict,late,returning=false){
 const [,name,hazards]=bosses[edict]||bosses.mirror
 return name+(returning?' returns':'')+' — '+hazards[late?1:0]+'.'
}
export function guardianPhases(q){
 const previous=q.firstEdict||q.trial?.previous
 return ['⅔ HP · '+guardianPhase(previous||q.edict,false,!!previous),'⅓ HP · '+guardianPhase(q.edict,true)]
}
export function phaseMessage(b,phase,count){
 const first=phase===2&&b.firstEdict
 const warning=guardianPhase(first||b.edict,phase===3,!!first)
 return 'Phase '+phase+' · '+(count===0?warning.split(' — ')[0]+' — no eligible tiles.':warning)
}

// The first surge starts at the waterline, or at the boss on a dry floor.
// Never spend the first surge on standing water or flood the whole second wave.
function surge(b,origin,open,late){
 const dry=open.filter(t=>!t.prop&&!wet(t))
 if(late)return dry.filter(t=>t.h<=1)
 const height=Math.min(...dry.map(t=>t.h))
 const low=dry.filter(t=>t.h===height)
 const sources=open.filter(wet)
 if(!sources.length)sources.push(origin)
 const distance=t=>Math.min(...sources.map(p=>dist(t,p)))
 low.sort((a,b)=>distance(a)-distance(b)||dist(a,origin)-dist(b,origin)||a.i-b.i)
 return low.slice(0,Math.min(8,Math.ceil(low.length/3)))
}
// Prefer the familiar spacing on the outer ring. The offset alone must
// never decide whether a stationary Mew can grow its first vine.
function growth(b,band,late){
 const occupied=new Set(b.units.filter(u=>u.hp&&!u.reserve).map(u=>u.i))
 const chosen=new Set()
 const free=t=>valid(t)&&!occupied.has(t.i)&&!chosen.has(t.i)
 const room=t=>near(b,t).every(p=>!occupied.has(p.i)||near(b,p).some(s=>s!==t&&free(s)))
 const options=band.filter(t=>free(t)&&!wet(t)&&!['ice','lava'].includes(t.kind))
 const preferred=t=>(t.i+Number(late))%3===0
 options.sort((a,b)=>Number(preferred(b))-Number(preferred(a))||a.i-b.i)
 for(const t of options){
  if(chosen.size&&!preferred(t))break
  if(room(t))chosen.add(t.i)
 }
 return options.filter(t=>chosen.has(t.i))
}
export function phaseTiles(b,v,kind,late){
 const origin=b.tiles[v.i]
 if(kind==='echo')return [origin]
 const open=b.tiles.filter(t=>!['void','bridge','wood'].includes(t.kind)&&t.i!==b.goal)
 if(kind==='current')return surge(b,origin,open,late)
 if(kind==='storm')return open.filter(t=>Math.min(t.x,t.z,b.w-1-t.x,b.h-1-t.z)===Number(late))
 const ring=t=>late?[2,3].includes(dist(t,origin)):dist(t,origin)===1
 // Snow already freezes water across the field. Include that in the
 // cue and let Flash freeze reach new ground after Whiteout.
 if(kind==='frost'||kind==='tide'&&late)
  return open.filter(t=>wet(t)||ring(t)&&valid(t)&&t.kind!=='ice')
 const band=open.filter(ring)
 if(kind==='seed')return growth(b,band,late)
 if(kind==='quake')return band.filter(t=>t.prop||t.h||!wet(t))
 if(kind==='flare'||kind==='ash'||kind==='mirror'&&late)
  return band.filter(t=>!wet(t)&&(t.prop||!t.burn||t.burn<3||kind==='ash'&&(t.h||late&&t.i%3===1&&t.kind!=='lava')))
 return band.filter(t=>!t.prop&&!wet(t))
}
