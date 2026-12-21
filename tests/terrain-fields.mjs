import assert from 'node:assert/strict'
import {template,brush,validateMap,readyForTest} from '../src/workshop.js'
import {setup,customBattle} from '../src/challenges.js'
import {kinds,props,slots,safe} from './terrain-reference.mjs'

// The same paint tools and file boundary as the editor. Do not patch a
// post-battle tile to manufacture a board the player could never create.
export function paint(def,i,kind,h,prop=''){
 brush(def,i,kind)
 if(prop)brush(def,i,prop)
 // Paint resets river beds and bridges. Then apply the requested relief.
 const delta=h-def.map.tiles[i].h
 for(let j=0;j<Math.abs(delta);j++)brush(def,i,delta>0?'raise':'lower')
 const t=def.map.tiles[i]
 assert.deepEqual([t.kind,t.h,t.prop],[kind,h,prop],'brush at '+i)
}
export function roundtrip(def){
 const data=JSON.stringify(def)
 const restored=validateMap(JSON.parse(data))
 assert.deepEqual(restored,def,'import changed the battlefield')
 assert.equal(readyForTest(restored),undefined)
 return restored
}
export function editorBattle(def,sky=def.weather){
 return customBattle({...setup('skirmish','Standard',def.map),edit:true,teams:def.teams,
  weather:sky,objective:def.objective,night:def.night,wild:['capture','defeat'].includes(def.objective)})
}
export function editor(blue=[137],red=[143],positions=[[48],[86]]){
 const def=template(-1)
 def.teams=[blue,red]
 for(const [s,row] of positions.entries())for(const i of row)assert.equal(brush(def,i,s?'red':'blue'),true)
 return def
}

export const imported=[],paintable=[]
for(const kind of kinds)for(const prop of props)for(let h=0;h<=6;h++){
 const tile={kind,h,prop}
 imported.push(tile)
 // A height brush on the sky turns it into ground. Cover on the river,
 // bridges, lava or sky first replaces that surface with grass.
 if(kind==='void'&&h!==0)continue
 if(prop&&['water','wood','bridge','void','lava'].includes(kind))continue
 paintable.push(tile)
}
export const teams=[[137,16,1,7,19,27],[94,109,124,4,81,35]]
// Every position sees each paintable combination exactly once. A fixed
// permutation changes the combinations on adjacent squares, while a stride
// through the table guarantees enough unoccupied space for two full teams.
const order=slots.slice()
for(let i=87,seed=21;i>0;i--){
 seed=seed*48271%2147483647
 const j=seed%(i+1),was=order[i]
 order[i]=order[j]
 order[j]=was
}
export function generated(index,file=false){
 const def=editor(teams[0],teams[1],[[],[]])
 const choices=file?imported:paintable
 def.map.name=(file?'Imported ':'Painted ')+index
 def.night=!!(index%2)
 for(const i of slots){
  const t=choices[(index+order[i]*(file?101:41))%choices.length]
  if(file)Object.assign(def.map.tiles[i],t)
  else paint(def,i,t.kind,t.h,t.prop)
 }
 const starts=order.filter(i=>safe(def.map.tiles[i]))
 assert.ok(starts.length>=12)
 for(let k=0;k<12;k++){
  const i=starts[(k+index)%starts.length]
  assert.equal(brush(def,i,k%2?'red':'blue'),true)
 }
 return roundtrip(def)
}
