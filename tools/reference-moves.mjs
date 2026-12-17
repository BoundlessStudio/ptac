// Verify move names, types, categories and species compatibility. This is
// reference data only. Game actions, charge times and levels are hand tuned.
// https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {species,ids} from '../src/roster.js'
import {moves} from '../src/rules.js'
const arg=process.argv.find(a=>a.startsWith('--data='))?.slice(7)
function lines(table){
 const dir={pokemon_moves:'.work/learn',pokemon_stats:'.work/move-feedback',pokemon_types:'.work/move-feedback',type_efficacy:'.work/party'}
 const file=join(arg||dir[table]||'.work/growth',table+'.csv')
 if(!existsSync(file))throw Error('Missing '+table+'.csv. Pass --data=path/to/pokeapi/data/v2/csv')
 return readFileSync(file,'utf8').trim().split(/\r?\n/).slice(1)
}
const rows=table=>lines(table).map(s=>s.split(','))
const lookup=Object.fromEntries(rows('move_names').filter(a=>a[1]==='9').map(([id,,name])=>[name.toLowerCase(),+id]))
const base=Object.fromEntries(rows('moves').map(row=>[row[0],row]))
const types=Object.fromEntries(rows('types')),classes=Object.fromEntries(rows('move_damage_classes'))
const direct=Array.from({length:152},()=>new Set())
// Direct learn records for the original form in Sword/Shield, BD/SP and
// Scarlet/Violet. A transfer from an earlier form alone does not qualify.
const recent=direct.map(()=>new Set())
for(const l of lines('pokemon_moves')){
 const [id,version,k]=l.split(',',3).map(Number)
 if(!direct[id])continue
 direct[id].add(k)
 if([20,23,25].includes(version))recent[id].add(k)
}
function possible(id,move){
 for(let n=id;species[n];n=species[n].parent)if(direct[n].has(move))return true
 return false
}
const fixture={},modern={}
for(const [k,m] of Object.entries(moves)){
 const id=lookup[k.toLowerCase()]
 if(!id)continue
 const row=base[id]
 assert.equal(m.type.toLowerCase(),types[row[3]],k+' type')
 assert.equal(m.category.toLowerCase(),classes[row[9]],k+' category')
 const can=ids.filter(n=>possible(n,id))
 for(const i of ids)if(species[i].learn.includes(k))assert.ok(can.includes(i),species[i].name+' · '+k)
 fixture[k]=[m.type,m.category,...can]
 modern[k]={generation:Number(row[2]),direct:ids.filter(n=>recent[n].has(id))}
}
const label=id=>types[id][0].toUpperCase()+types[id].slice(1)
const roster=Array.from({length:151},()=>({base:[],types:[]}))
for(const [id,i,n] of rows('pokemon_stats'))if(id<=151)roster[id-1].base[i-1]=Number(n)
for(const [id,n,i] of rows('pokemon_types'))if(id<=151)roster[id-1].types[i-1]=label(n)
const chart={}
for(const [src,dest,n] of rows('type_efficacy'))if(src<=18&&dest<=18)(chart[label(src)]??={})[label(dest)]=Number(n)/100
for(const [file,expected] of [['tests/reference-moves.json',fixture],['tests/reference-modern.json',modern],['tests/reference-roster.json',{roster,chart}]]){
 if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(expected))
 else assert.deepEqual(expected,JSON.parse(readFileSync(file)))
}
console.log('Confirmed',Object.keys(fixture).length,'named moves across',ids.length,'base species including earlier evolutionary stages.')

