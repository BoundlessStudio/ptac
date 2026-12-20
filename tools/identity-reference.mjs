// PokeAPI data/v2/csv, original forms only. This is a build-time audit.
// node tools/identity-reference.mjs --data=path/to/csv [--write]
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {dex} from '../src/species.js'
const dir=process.argv.find(s=>s.startsWith('--data='))?.slice(7)||'.work/ref'
const table=n=>readFileSync(join(dir,n+'.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','))
const lookup=n=>Object.fromEntries(table(n))
const abilities=lookup('abilities'),items=lookup('items')
const pretty=n=>n.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ')
const allowed=Array.from({length:151},()=>[]),evolutions={}
for(const [i,a] of table('pokemon_abilities'))if(i<=151)allowed[i-1].push(pretty(abilities[a]))
for(const [,id,t,,base,item,level] of table('pokemon_evolution')){
 if(id>151||dex[id-1][4]>151||!+base||evolutions[id])continue
 evolutions[id]=+t===1?['Level',+level]:['Item',+t===2?'Linking Cord':pretty(items[item])]
}
const move=table('move_names').filter(row=>row[1]==='9')
const ids=Object.fromEntries(move.map(([n,,name])=>[name,n]))
const learn=allowed.map(()=>new Set())
for(const [i,,k] of table('pokemon_moves'))if(i<=151)learn[i-1].add(k)
function can(index,k){
 for(let id=index+1;id&&id<=151;id=dex[id-1][4])if(learn[id-1]?.has(k))return true
 return false
}
const entries={}
for(const name of 'Sandstorm/Leech Seed/Toxic/Seismic Toss/Submission/Brick Break/Confuse Ray/Reflect/Light Screen/Crunch/Glare/Protect/Detect/Substitute/Roar/Whirlwind/Will-O-Wisp/Confusion/Scratch/Withdraw/Bug Bite/U-turn/Volt Switch/Baton Pass/Jump Kick/Dragon Rush/Fire Blast/Future Sight/Grass Knot/Sticky Web/Sand Tomb/Circle Throw/Sludge Wave/Infestation/Shadow Sneak/Aqua Ring/Ingrain/Shock Wave/Smack Down/Dragon Tail/Bind/Flame Burst/Power Whip/Fire Spin/Leech Life/Water Sport/Poison Tail/Flame Charge'.split('/')){
 assert.ok(ids[name],name)
 entries[name]=learn.flatMap((_,i)=>can(i,ids[name])?[i+1]:[])
}
const audit={abilities:allowed,evolutions,items:Object.values(items),entries}
const file='tests/reference-identity.json'
if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(audit))
else assert.deepEqual(audit,JSON.parse(readFileSync(file)))
console.log('Checked',allowed.length,'ability sets,',Object.keys(evolutions).length,'evolutions and',Object.keys(entries).length,'candidate learnsets.')
