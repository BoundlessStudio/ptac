// Build Jamie's review copy from the readable change list and the same
// campaign data the game uses. No server or runtime fetches are needed.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {places,landmarks,towns,routes,localPool,adjacent} from '../src/kanto/atlas.js'
import {storyline,requests,cast,passes,catalogByKey} from '../src/story.js'
import {gyms,elite,caps} from '../src/kanto/leaders.js'
import {notorietyNames} from '../src/kanto/progress.js'
import {closingLine,sceneFor} from '../src/kanto/plot.js'
import {signals} from '../src/kanto/silph.js'
import {discoveries} from '../src/kanto/discoveries.js'
import {species,ids} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {battlefields} from '../src/boards.js'

const text=path=>fs.readFileSync(path,'utf8')
const document=text('KANTO_STATUS.md')
const entries=[]
let section
for(const line of document.split(/\r?\n/)){
 if(line.startsWith('## '))section=line.slice(3)
 if(!line.startsWith('| ')||/^\| (Work \||---)/.test(line))continue
 const cells=line.split('|').slice(1,-1).map(n=>n.trim())
 assert.equal(cells.length,4,line)
 const [name,kind,body,evidence]=cells
 const links=[...evidence.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map(([,label,path])=>{
  assert.ok(/^[\w/. -]+$/.test(path)&&fs.existsSync(path),path)
  return [label,path]
 })
 assert.ok(links.length&&section&&name&&kind&&body,line)
 entries.push({section,name,kind,body,links})
}
const count=(list,field)=>Object.fromEntries([...new Set(list.map(r=>r[field]))].map(v=>[v,list.filter(r=>r[field]===v).length]))
const statuses=count(entries,'kind')
assert.equal(new Set(entries.map(e=>e.section+e.name)).size,entries.length)
// Moving built features to Verified must keep all the original work covered.
const original=entries.filter(r=>parseInt(r.section,10)<10)
assert.equal(original.length,86)
assert.ok(original.every(r=>['Built','Verified','Kept','Retired'].includes(r.kind)))
assert.equal(entries.filter(r=>r.section.startsWith('10 ')).length,14)
assert.ok(entries.every(r=>['Built','Verified','Kept','Retired','Deferred','Untested'].includes(r.kind)))
const jobTitles={duel:'Trainer battle',capture:'Capture',rescue:'Rescue',block:'Intercept',siege:'Sabotage',escort:'Escort',guard:'Protect',control:'Hold ground',escape:'Escape',defeat:'Defeat the opposition',survive:'Survive',sneak:'Infiltrate',boss:'Boss battle'}
const requirements=q=>[
 q.post&&'Champion',
 q.min&&(q.min+' Badge'+(q.min===1?'':'s')),
 q.evidence&&'Two Rocket leads',
 q.honor&&landmarks[q.honor].name+' recognition',
 q.notoriety&&notorietyNames[q.notoriety],
 ...q.requires.map(key=>catalogByKey[key].title)
].filter(Boolean)
const other={starterA:'Unchosen starter',starterB:'Remaining starter',otherFossil:'Remaining fossil',otherFighter:'Remaining Dojo partner'}
const asName=id=>other[id]||species[id].name
// The reference has no active save. Show the real alternatives when
// progress changes who calls or what a player can do in a mission.
const versions=q=>{
 if(q.key==='silphTest')return Object.entries(signals).map(([org,v])=>({
  npc:v.speaker,label:org+' · '+cast[v.speaker][0]+' · '+v.title,
  line:v.details,extra:jobTitles[v.objective]+' · '+v.gift
 }))
 if(['duel','catch','mentor1'].includes(q.key))return [1,25].map(first=>({
  npc:q.speaker,label:first===25?'Pikachu':'Bulbasaur, Charmander or Squirtle',
  line:sceneFor({trainer:{first}},q).details
 }))
 if(q.key==='catch2')return q.tracks.map(id=>({
  npc:q.speaker,label:asName(id),line:sceneFor({trainer:{first:1},grassPick:id},q).details
 }))
}
const missions=[...storyline,...requests].map(q=>{
 assert.ok(jobTitles[q.objective]&&cast[q.speaker]&&landmarks[q.place],q.key)
 const info=[q.org,q.rocket&&'Team Rocket',q.tutorial&&'Oak’s lessons',q.rival!=null&&'Rival',
  q.tech&&passes[q.tech],q.keyItem,q.mentor!=null&&'Mentor',q.rematch!=null&&'Rematch',q.edict&&asName(q.enemy[0]),
  q.partner&&asName(q.partner),q.pick?.map(asName).join(' or ')].filter(Boolean)
 const branches=versions(q)
 const [reply]=closingLine(q)
 if(reply!==q.speaker)info.push('Closing dialogue · '+cast[reply][0])
 return {section:q.side?'Optional requests':'Story encounters',kind:q.side?(q.post?'Postgame':'Requests'):'Story',
  name:q.title,body:branches?null:q.details,branches,npc:q.speaker,by:q.key==='silphTest'?'Silph commitment':cast[q.speaker][0],key:q.key,loc:landmarks[q.place].name,
  objective:q.key==='silphTest'?'Three possible assignments':jobTitles[q.objective],field:battlefields[q.map].name,info,requires:requirements(q)}
})
const gates={...passes,badges:'Eight Badges',champion:'Champion',anglers:'Cerulean City recognition',
 ferry:'Vermilion City recognition',reserve:'Fuchsia City recognition',research:'Pallet Town recognition'}
const locationKind={town:'Towns',landmark:'Landmarks',route:'Routes'}
const roadLabel=r=>{
 if(!r.gate)return r.method==='walk'?'':' ('+r.method+')'
 if(r.gate==='flute')return ' (Poké Flute · '+catalogByKey.flute.title+')'
 const d=discoveries[r.gate]
 assert.ok(d&&passes[d.move],r.gate)
 return ' ('+passes[d.move]+' · '+d.title+')'
}
const stops=places.map(p=>{
 const pool=localPool(p).map(asName)
 const roads=adjacent(p.id).map(r=>landmarks[r.to].name+roadLabel(r))
 const jobs=missions.filter(o=>o.loc===p.name).map(o=>o.name)
 const extra={victory:'Eight Badges',indigo:'Strength · Hiker and rival on Victory Road',seafoam:'Surf'}
 const gate=[extra[p.id],gates[p.gate]].filter(Boolean).join(' + ')
 return {section:locationKind[p.kind],kind:locationKind[p.kind],name:p.name,body:p.detail,gate,roads,pool,jobs,center:!!p.center}
})
const leaders=[...gyms.map(g=>({section:g.id===7?'Eighth Badge':'Your first seven Badges in any order',
 kind:g.id===7?'Final Gym':'Open order',name:g.name,loc:g.venue,npc:g.npc,type:g.type,body:g.line,
 field:battlefields[g.map].name,weather:g.weather,badge:g.badge+' Badge',move:g.tm,
 teams:g.teams.map((team,i)=>({ace:caps[g.id===7?7:i]-1,order:g.id===7?8:i+1,party:team.map(asName)}))})),
 ...elite.map((g,i)=>({section:'Indigo Plateau',kind:i===4?'Champion':'Elite Four',name:g.name,npc:g.npc,
  loc:'Match '+(i+1),type:g.type,body:g.line,field:battlefields[g.map].name,weather:g.weather,level:g.level}))]
const scale={destinations:places.length,roads:routes.length,towns:towns.length,habitats:stops.filter(p=>p.pool.length).length,
 story:storyline.length,requests:requests.length,species:ids.length,moves:Object.keys(moves).length,
 fields:battlefields.length,people:cast.length,gyms:gyms.length,league:elite.length}
assert.deepEqual(scale,{destinations:59,roads:71,towns:10,habitats:53,story:44,requests:78,species:151,moves:192,fields:48,people:24,gyms:8,league:5})
assert.ok(stops.every(p=>p.name&&p.roads.length))
const embed=(file,type)=>'data:'+type+';base64,'+fs.readFileSync('assets/'+file).toString('base64')
const art={ATLAS:embed('atlas.webp','image/webp'),CREST:embed('crest.svg','image/svg+xml'),CAST:embed('icons-cast.webp','image/webp')}
const font=(name,file,weight)=>'@font-face{font-family:'+name+';font-weight:'+weight+';font-display:swap;src:url('+embed(file+'.woff2','font/woff2')+') format("woff2")}'
const fonts=font('Lora','lora600',600)+font('Nunito','nunito-sans600',600)+font('Nunito','nunito-sans800',800)
const payload=JSON.stringify({entries,missions,stops,leaders,scale,statuses}).replaceAll('<','\\u003c')
const content={...art,FONTS:fonts,DATA:payload}
const html=text('tools/kanto-status.html').replace(/\{\{([A-Z]+)\}\}/g,(_,key)=>{
 assert.ok(content[key],key)
 return content[key]
})
assert.ok(!html.includes('{{DATA}}'))
fs.writeFileSync('KANTO_STATUS.html',html)
console.log('Kanto review ·',entries.length,'entries ·',missions.length,'missions ·',stops.length,'destinations ·',leaders.length,'Leaders and League opponents')
console.log(statuses)
