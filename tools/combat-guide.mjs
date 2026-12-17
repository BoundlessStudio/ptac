// Export the same learn levels, effects, categories and type checks as the
// game. No fetch or external assets are needed to read the finished guide.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {species,ids,passives} from '../src/roster.js'
import {moves,types,color,altersStats,coverageMove,moveInfo,moveTiming,terrainRules,weatherRules,statusText} from '../src/rules.js'
import {changes,statRule,statText} from '../src/battle-stats.js'
import {currentName} from '../src/move-names.js'
import {termList} from '../src/terms.js'
import {moveNote} from '../src/move-guide.js'
import {effectiveness} from '../src/combat.js'
import {innateBlock,ailment} from '../src/conditions.js'

const root=new URL('../',import.meta.url)
const text=file=>readFileSync(new URL(file,root),'utf8')
const url=file=>new URL('feedback/combat-update/'+file,root)
mkdirSync(url(''),{recursive:true})
const reference=JSON.parse(text('tests/reference-modern.json'))
const prior=JSON.parse(text('tests/learnsets-v28.json')).map(row=>row.split('/'))
const old=new Set(prior.flat().map(currentName))
const aliases=Object.fromEntries(prior.flat().filter(k=>currentName(k)!==k).map(k=>[currentName(k),k]))
function csv(path,rows){
 const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"'
 assert.ok(rows.every(row=>row.length===rows[0].length))
 writeFileSync(url(path),'\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n')
}
const yn=b=>b?'Yes':'No'
const catalogue=[['Move','Previous name','Type','Category','Power','Base healing','Range in tiles','EP','Area','Aim','Timing','Charge in ticks','Changes stats','New move','Name source','Species','Opens on','In battle','Field notes']]
const learnsets=[['Dex','Pokémon','Types','Move','Level','Starting slot','Type','Category','EP','Coverage','Changes stats','New pairing','Direct modern record']]
const parents=new Map()
for(const id of ids)for(const [next] of species[id].evolutions)parents.set(next,id)
const roster=ids.map(id=>{
 const s=species[id],was=new Set(prior[id-1].map(currentName))
 const learn=s.learn.map((name,i)=>{
  const m=moves[name],level=s.levels[i],coverage=coverageMove(s,m),fresh=!was.has(name)
  const recorded=reference[name]?.direct.includes(id)
  assert.ok(!fresh||recorded,s.name+' · '+name)
  learnsets.push([id,s.name,s.types.join(' / '),name,level,i<4?i+1:'',m.type,m.category,m.c,yn(coverage),yn(altersStats(m)),yn(fresh),recorded==null?'':yn(recorded)])
  return {name,level,coverage,fresh}
 })
 const inherited=[]
 const seen=new Set(s.learn)
 for(let p=parents.get(id);p;p=parents.get(p)){
  const source=species[p]
  for(const [i,name] of source.learn.entries())if(!seen.has(name)){
   inherited.push({name,level:source.levels[i],from:p})
   seen.add(name)
  }
 }
 return {id,name:s.name,types:s.types,passive:s.passive,ability:passives[s.passive],base:s.base,learn,inherited}
})
function target(m){
 if(m.effect==='weather')return 'Battlefield'
 if(!m.r)return m.shape==='single'?'Self':m.shape==='ring'?'Around user':'User and nearby allies'
 if(m.effect==='swap'&&!m.p)return 'Foe or loose cover'
 if(m.effect==='shift')return 'Another ally'
 if(m.effect==='copy')return 'Ally or foe'
 return {enemy:'Foe',tile:'Tile',ally:'Ally or self',empty:'Clear tile'}[m.target]
}
const list=Object.values(moves).sort((a,b)=>a.name.localeCompare(b.name,'en')).map(m=>{
 const {name,type,category,p,r,c,shape,delay}=m
 const info=moveInfo(m),aim=target(m),stats=altersStats(m),known=!!reference[name],fresh=!old.has(name)
 const note=p<0?'Heals up to '+(-p)+' HP plus the user’s level.':moveNote(m,25)
 const users=roster.filter(s=>s.learn.some(l=>l.name===name))
 const starts=users.filter(s=>s.learn.slice(0,4).some(l=>l.name===name)).length
 assert.ok(aim&&users.length)
 const prev=aliases[name]||''
 catalogue.push([name,prev,type,category,Math.max(0,p),Math.max(0,-p),r,c,shape,aim,moveTiming(m),delay,yn(stats),yn(fresh),known?'Pokémon':'Tactical',users.length,starts,info,note])
 // The multiplier is the exact game matchup before terrain, facing,
 // training and damage modifiers. Status moves get no damage rating.
 const matchup=p>0?ids.map(i=>effectiveness(m,species[i])):null
 const blocked=!p&&(ailment(m.effect)||m.target==='enemy')?ids.filter(i=>!effectiveness(m,species[i])||innateBlock(species[i],m.effect)):[]
 return {name,prev,type,category,p,r,c,shape,delay,timing:moveTiming(m),info,note,stats,known,fresh,aim,matchup,blocked}
})
const title=s=>s[0].toUpperCase()+s.slice(1)
const entries=obj=>Object.entries(obj).map(([k,v])=>[title(k),v])
const words=keys=>keys.map(k=>{
 const term=termList(k)[0]
 assert.ok(term?.[0]===k,'Unknown term '+k)
 return term
})
const terms=[
 ['Stats and timing',words(['Physical','Special','Status','Speed','Steps','Jump','EP','Recovery','Ticks','Instant','Charge','Break charge','Short recovery','Friendship','Same type','High ground'])],
 ['Temporary stats',Object.entries(changes).map(([k,d])=>[d.label,statText[k]])],
 ['Targeting',words(['Leap','Arc','Cross','Burst','Cone','Ring','Line','Friendly fire','Shove away','Draw closer'])],
 ['Conditions',entries(Object.fromEntries(Object.entries(statusText).filter(([k])=>!changes[k])))],
 ['Weather',entries(weatherRules)],['Terrain',entries(terrainRules)]
]
const data={roster,list,terms,statRule,types:Object.fromEntries(types.map(t=>[t,color(t)]))}
const learned=roster.flatMap(s=>s.learn)
const counts={species:roster.length,moves:list.length,unlocks:learned.length,added:learned.filter(k=>k.fresh).length,inheritance:roster.flatMap(s=>s.inherited).length}
assert.deepEqual(counts,{species:151,moves:257,unlocks:3560,added:993,inheritance:164})
assert.equal(list.filter(m=>m.fresh).length,52)
assert.equal(list.filter(m=>m.known).length,139)
const source=file=>text('tools/combat-guide/'+file).trim()
const html=source('guide.html').replace('/*MOVECOUNT*/',list.length).replace('/*STYLE*/',()=>source('guide.css'))
 .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
 .replace('/*SCRIPT*/',()=>source('guide.js'))
 .replace(/asset\(([\w.-]+)\)/g,(_,name)=>{
  const mime=name.endsWith('.webp')?'image/webp':name.endsWith('.svg')?'image/svg+xml':'font/woff2'
  return 'data:'+mime+';base64,'+readFileSync(new URL('assets/'+name,root)).toString('base64')
 })
assert.ok(!/\/\*(STYLE|DATA|SCRIPT)\*\/|asset\(/.test(html),'Unresolved template variable')
assert.ok(!/\bNaN\b|undefined power/.test(JSON.stringify(data)),'Missing forecast value')
writeFileSync(url('Battle-guide.html'),html+'\n')
csv('Move-list.csv',catalogue)
csv('Learnsets.csv',learnsets)
console.log('Offline guide and two CSVs',counts)
