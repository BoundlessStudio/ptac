// A replayable covering array. The first two axes are an explicit Cartesian
// product. Every other axis gets an independent permutation. If a pair is
// still absent, add it with a deterministic choice of the remaining values.
// Count completed trials separately. Skipping a failing trial cannot pass.
import assert from 'node:assert/strict'

export function random(seed){
 let n=seed>>>0
 return limit=>{
  n=(n+0x6d2b79f5)>>>0
  let k=n
  k=Math.imul(k^k>>>15,k|1)
  k^=k+Math.imul(k^k>>>7,k|61)
  return ((k^k>>>14)>>>0)%limit
 }
}
export function shuffled(n,roll){
 const list=Array.from({length:n},(_,i)=>i)
 for(let j=n-1;j>0;j--){
  const i=roll(j+1),saved=list[i]
  list[i]=list[j];list[j]=saved
 }
 return list
}
export function crossOptions(domains,seed){
 const roll=random(seed),axes=Object.keys(domains),sizes=Object.values(domains).map(a=>a.length)
 assert.ok(sizes.length>=2&&sizes.every(k=>k>0))
 for(const axis of axes)assert.equal(new Set(domains[axis]).size,domains[axis].length,'duplicate '+axis)
 const [n,m]=sizes,columns=axes.map(()=>[shuffled(n,roll),shuffled(m,roll)])
 const pairs=axes.flatMap((_,i)=>axes.slice(i+1).map((_,z)=>{
  const j=i+z+1
  return {i,j,span:sizes[j],seen:new Uint8Array(sizes[i]*sizes[j])}
 }))
 const rows=[]
 const mark=indices=>{
  for(const {i,j,span,seen} of pairs)seen[indices[i]*span+indices[j]]=1
 }
 function add(indices){
  rows.push(indices);mark(indices)
 }
 for(let a=0;a<n;a++)for(let b=0;b<m;b++){
  add(sizes.map((len,x)=>x===0?a:x===1?b:(columns[x][0][a]+columns[x][1][b])%len))
 }
 for(const {i,j,span,seen} of pairs)for(let k=0;k<seen.length;k++)if(!seen[k]){
  const next=sizes.map(s=>roll(s))
  next[i]=Math.floor(k/span);next[j]=k%span
  add(next)
 }
 for(const p of pairs)p.seen.fill(0)
 const completed=new Set()
 return {
  size:rows.length,
  get(index){
   assert.ok(Number.isInteger(index)&&index>=0&&index<rows.length,'Invalid trial '+index)
   return Object.fromEntries(axes.map((axis,x)=>[axis,domains[axis][rows[index][x]]]))
  },
  pass(index){
   assert.ok(Number.isInteger(index)&&index>=0&&index<rows.length,'Invalid completion '+index)
   assert.ok(!completed.has(index),'Repeated trial '+index)
   completed.add(index)
   mark(rows[index])
  },
  verify(){
   assert.equal(completed.size,rows.length,'incomplete trials')
   let options=0
   for(const {i,j,seen} of pairs){
    assert.ok(!seen.includes(0),'missing value pair between '+axes[i]+' and '+axes[j])
    options+=seen.length
   }
   return {trials:rows.length,dimensions:axes.length,pairs:pairs.length,valuePairs:options}
  }
 }
}
export function selection(size){
 const arg=process.argv.find(s=>s.startsWith('--case='))
 if(arg)assert.match(arg,/^--case=\d+$/,'Expected an integer trial index')
 const filter=arg?Number(arg.slice(7)):null
 if(filter!==null)assert.ok(Number.isInteger(filter)&&filter>=0&&filter<size,'Unknown case '+filter)
 return filter===null?Array.from({length:size},(_,i)=>i):[filter]
}
