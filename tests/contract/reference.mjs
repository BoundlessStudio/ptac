// Versioned inputs for the arithmetic oracle and progression audit. This
// module must stay usable without importing the game or its data modules.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export const version='2.1'
export const skies=['Clear','Rain','Sun','Snow','Sandstorm','Thunder']
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const fixture=name=>JSON.parse(read('../reference-'+name+'.json'))
export const {chart,roster}=fixture('roster')
const identity=fixture('identity'),official=fixture('moves')
function table(name,head){
 const rows=read(version+'/'+name+'.tsv').replaceAll('\r','').trimEnd().split('\n')
 const keys=head.split(' ')
 assert.equal(rows.shift(),keys.join('\t'),name+' header')
 return rows.map((line,i)=>{
  const values=line.split('\t')
  assert.equal(values.length,keys.length,name+' line '+(i+2))
  return Object.fromEntries(keys.map((key,j)=>[key,values[j]]))
 })
}
function distinct(items,key){
 const values=items.map(v=>v[key])
 assert.equal(new Set(values).size,values.length,'duplicate '+key)
 return Object.fromEntries(items.map(v=>[v[key],v]))
}
const numeric=(v,keys)=>{
 for(const key of keys.split(' ')){
  assert.match(v[key],/^-?\d+$/)
  v[key]=Number(v[key])
 }
 return v
}
export const dex=distinct(table('species','id name passive mode stage hp atk def spa spdDef spd evolutions').map(v=>{
 numeric(v,'id stage hp atk def spa spdDef spd')
 assert.ok(identity.abilities[v.id-1].includes(v.passive),v.name+' ability')
 return {...v,...roster[v.id-1],evolutions:JSON.parse(v.evolutions),native:new Map()}
}),'id')
export const ids=Object.values(dex).map(s=>s.id)
assert.equal(ids.length,151)
assert.deepEqual(ids,Array.from({length:151},(_,i)=>i+1))
export const rules=distinct(table('moves','name type category p r c effect arg shape delay target extras').map(v=>{
 numeric(v,'p r c delay')
 if(v.effect!=='weather')numeric(v,'arg')
 const {extras,...move}=v
 if(official[move.name])assert.deepEqual([v.type,v.category],official[move.name].slice(0,2),v.name)
 return {...move,...JSON.parse(extras)}
}),'name')
export const names=Object.keys(rules)
assert.equal(names.length,192)
for(const {id,move,level} of table('native','id move level')){
 assert.ok(rules[move]&&dex[id]&&!dex[id].native.has(move),id+' '+move)
 assert.ok(Number.isInteger(+level)&&+level>=1&&+level<=55,move)
 dex[id].native.set(move,+level)
}
for(const {id,machines} of table('machines','id machines')){
 assert.ok(dex[id]&&!dex[id].tm)
 const list=machines?machines.split('/'):[]
 dex[id].tm=new Set(list)
 assert.equal(dex[id].tm.size,list.length)
 assert.ok(list.every(k=>rules[k]))
}
for(const s of Object.values(dex)){
 assert.ok(s.tm&&s.native.size)
 for(const e of s.evolutions){
  const child=dex[e[0]]
  assert.ok(child&&!child.parent&&['Level','Item'].includes(e[1]))
  child.parent=s.id;child.evolution=e
 }
}
export function line(id){
 const result=[]
 for(let s=dex[id];s;s=dex[s.parent]){
  assert.ok(!result.includes(s),'cycle in evolution path')
  result.push(s)
 }
 return result
}
export const caseId=(id,move)=>String(id).padStart(3,'0')+'-'+move.toLowerCase().replaceAll(' ','-')
export const pairs=table('pairs','case id move route from unlock level').map(v=>numeric(v,'id from unlock level'))
export const byKey=distinct(pairs,'case')
export const learned=pairs.filter(p=>p.route!=='tm')
export const discs=pairs.filter(p=>p.route==='tm')
const expected=[]
for(const id of ids){
 const chain=line(id)
 for(const move of names){
  const origin=chain.find(s=>s.native.has(move))
  const src=origin||chain.find(s=>s.tm.has(move))
  if(!src)continue
  const unlock=src.native.get(move)??1
  const path=chain.slice(0,chain.indexOf(src))
  const level=Math.max(unlock,...path.map(s=>s.evolution[1]==='Level'?s.evolution[2]:1))
  const route=!origin?'tm':src.id===id?'native':'inherited'
  expected.push({case:caseId(id,move),id,move,route,from:src.id,unlock,level})
 }
}
// Exact ordered equality protects sharding as well as missing/extra cases.
assert.equal(pairs.length,expected.length)
for(const [i,row] of pairs.entries())assert.deepEqual(row,expected[i],'manifest row '+(i+2))
assert.deepEqual(['native','inherited','tm'].map(k=>pairs.filter(p=>p.route===k).length),[2982,125,317])
assert.equal(learned.length*ids.length*skies.length,2814942)

export function select(argv=process.argv.slice(2)){
 const opts=argv.filter(k=>k.startsWith('--case='))
 assert.ok(opts.length<=1,'Use one --case=NNN-move-name')
 if(!opts.length)return pairs
 const row=byKey[opts[0].slice(7)]
 assert.ok(row&&pairs.includes(row),'Unknown pair '+opts[0])
 return [row]
}
