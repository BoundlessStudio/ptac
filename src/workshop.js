import {regions,board,battlefields,valid,wet,closest} from './boards.js'
import {objectives} from './combat.js'
import {skies,terrainRules,clamp} from './rules.js'
import {species} from './roster.js'
export const tools=[
 ['camera','Hand','Orbit'],['raise','ChevronUp','Raise'],['lower','ChevronDown','Lower'],['clear','Eraser','Erase'],
 ['grass','Leaf','Grass'],['road','Route','Path'],['stone','Mountain','Stone'],['water','Waves','Water'],
 ['bridge','Castle','Bridge'],['wood','Move','Timber'],['marsh','Droplets','Marsh'],['ice','Gem','Ice'],
 ['sand','Sun','Sand'],['snow','Snowflake','Snow'],['lava','Flame','Lava'],['void','Cloud','Sky'],
 ['tree','TreePine','Tree'],['rock','MountainSnow','Rock'],['vines','Flower2','Vines'],['wall','Shield','Wall'],
 ['blue','Users','Ally'],['red','Swords','Foe'],['goal','Flag','Goal']
]
export const needsMark=key=>['guard','block','rescue','siege','escape','sneak','escort','control'].includes(key)
export const features=['mill','village','grove','watch','gate','port','cave','ruins','lab','heart']
export function template(id=0){
 const raw=board(Math.max(0,id)),map={...raw,starts:[[],[]]}
 if(id<0)for(const t of map.tiles){t.prop='';t.kind='grass';t.h=1}
 map.name=id<0?'Untitled glade':raw.name+' · Custom'
 return {format:'wild-field',version:1,map,objective:'duel',weather:'Clear',night:false,teams:[[25,6,9],[94,143,95]]}
}
export function fieldFor(def){
 const b={...def.map,objective:def.objective,weather:def.weather,night:def.night,units:[],casts:[],goalHP:0,round:1,log:[],label:def.map.name,mode:'Editor'}
 if(needsMark(def.objective)&&def.map.goal!=null){
  b.goal=def.map.goal;b.goalSide=['guard','block'].includes(def.objective)?0:1
  if(['siege','guard'].includes(def.objective))b.goalHP=80
 }else delete b.goal
 return b
}
export function brush(def,id,tool){
 const map=def.map,t=map.tiles[id],was=JSON.stringify([t,map.starts,map.goal])
 if(!t)return
 const drop=()=>{map.starts=map.starts.map(row=>row.filter(i=>i!==id));if(map.goal===id)delete map.goal}
 if(['blue','red','goal'].includes(tool)){
  if(!valid(t)||['lava'].includes(t.kind))return 'Choose an open, safe tile.'
  const s=tool==='red'?1:0
  const had=tool==='goal'?map.goal===id:map.starts[s].includes(id)
  if(tool!=='goal'&&!had&&map.starts[s].length>=6)return 'Six positions placed. Select one again to remove it.'
  drop()
  if(!had){
   if(tool==='goal'){map.goal=id;if(!needsMark(def.objective))def.objective='control'}
   else map.starts[s].push(id)
  }
 }else if(['raise','lower'].includes(tool)){
  if(t.kind==='void'){t.kind='grass';t.h=0}
  t.h=clamp(t.h+(tool==='raise'?1:-1),0,6)
 }else if(['tree','rock','wall','vines'].includes(tool)){
  drop()
  if(['void','water','lava','bridge','wood'].includes(t.kind)){t.h=1;t.kind='grass'}
  t.prop=tool
 }else if(tool==='clear'){
  drop();t.prop='';t.kind='grass';t.h=1
 }else if(Object.hasOwn(terrainRules,tool)){
  t.kind=tool;t.prop=''
  if(['void','lava'].includes(tool))drop()
  if(['bridge','wood'].includes(tool))t.h=1
  if(['void','water','marsh','lava'].includes(tool))t.h=0
 }
 return was!==JSON.stringify([t,map.starts,map.goal])
}
export function validateMap(data){
 const fail=()=>{throw Error('Choose a valid Pokémon Tactics battlefield file.')}
 if(!data||data.format!=='wild-field'||data.version!==1)fail()
 const {map,objective,weather,teams}=data
 if(!Object.hasOwn(objectives,objective)||!skies.includes(weather)||!map||map.w!==11||map.h!==8||!Array.isArray(map.tiles)||map.tiles.length!==88||!Number.isInteger(map.region)||!regions[map.region])fail()
 const tiles=map.tiles.map((t,i)=>{
  if(!t||!Object.hasOwn(terrainRules,t.kind)||!Number.isInteger(t.h)||t.h<0||t.h>6||!['','tree','rock','wall','vines'].includes(t.prop))fail()
  return {i,x:i%11,z:Math.floor(i/11),kind:t.kind,h:t.h,prop:t.prop}
 })
 if(!Array.isArray(map.starts)||map.starts.length!==2||!map.starts.every(row=>Array.isArray(row)&&row.length<=6))fail()
 const marked=map.starts.flat()
 if(map.goal!=null)marked.push(map.goal)
 if(new Set(marked).size!==marked.length||!marked.every(i=>Number.isInteger(i)&&valid(tiles[i])&&tiles[i].kind!=='lava'))fail()
 if(!Array.isArray(teams)||teams.length!==2||!teams.every(row=>Array.isArray(row)&&row.length>=1&&row.length<=6&&row.every(i=>Number.isInteger(i)&&species[i])))fail()
 const templateId=Number.isInteger(map.id)&&battlefields[map.id]?map.id:0
 const clean={id:templateId,name:String(map.name||'Workshop').replace(/[<>]/g,'').trim().slice(0,36),region:map.region,feature:features.includes(map.feature)?map.feature:'ruins',tiles,w:11,h:8,starts:map.starts.map(a=>[...a])}
 if(map.goal!=null)clean.goal=map.goal
 return {format:'wild-field',version:1,map:clean,objective,weather,teams:structuredClone(teams),night:!!data.night}
}
export function readyForTest(def){
 const {map,teams,objective}=def
 const goal=needsMark(objective)?map.goal:undefined
 const open=map.tiles.filter(t=>valid(t)&&t.kind!=='lava'&&t.i!==goal)
 if(open.length<teams.flat().length+(objective==='escort'?1:0))return 'Add more open tiles for deployment.'
 if(needsMark(objective)&&goal==null)return 'Mark the destination with the Goal brush.'
 if(!open.some(t=>!wet(t)))return 'Place at least one dry tile.'
}

