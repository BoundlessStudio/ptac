// Compare both front and side poses, using the real camera samples from
// action-render.mjs. Keep the original 160 px scale across all species.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {species} from '../src/roster.js'
import {extraNames} from '../src/motion-library.js'

const label=process.argv.find(k=>k.startsWith('--out='))?.slice(6)||'poses'
assert.match(label,/^[a-z\d-]+$/)
const dir=resolve('.work/kanto/acting',label)
const {columns,poses,sensor,errors,missing}=JSON.parse(readFileSync(resolve(dir,'render.json')))
assert.ok(poses)
assert.deepEqual([errors,missing],[[],[]])
assert.deepEqual(columns,['early','mid','late',...extraNames])
assert.deepEqual(sensor.map(s=>s.id),Array.from({length:151},(_,i)=>i+1))

const perRow=4,perSheet=perRow*7,cell=160
for(let from=0;from<sensor.length;from+=perSheet){
 const batch=sensor.slice(from,from+perSheet)
 const width=perRow*cell*2,height=Math.ceil(batch.length/perRow)*(cell+26)
 const pictures=[],titles=[]
 for(const [k,{id,name,frames}]of batch.entries()){
  assert.equal(name,species[id].name)
  const input=readFileSync(resolve(dir,id+'.png'))
  const left=(k%perRow)*cell*2,top=Math.floor(k/perRow)*(cell+26)
  const side=frames.filter(f=>f.t===.54&&f.name!=='eat')
  const pose=side[(id*7)%side.length]
  assert.ok(extraNames.includes(pose.name)&&pose.visible>=45)
  for(const [view,column]of [1,columns.indexOf(pose.name)].entries()){
   const frame=await sharp(input).extract({left:column*cell,top:view*cell,width:cell,height:cell}).png().toBuffer()
   pictures.push({input:frame,left:left+view*cell,top})
  }
  titles.push(`<g transform="translate(${left} ${top})">
   <rect width="319" height="160" fill="url(#sky)"/>
   <text x="9" y="178" fill="#ffe190">#${id}  ${name}</text>
   <text x="170" y="178" fill="#b8e9ff">${pose.name}</text></g>`)
 }
 const bg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="Arial" font-size="14">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#597b98"/><stop offset="1" stop-color="#afc5d6"/></linearGradient></defs>
 <rect width="100%" height="100%" fill="#122536"/>${titles.join('')}</svg>`)
 const out='sheet-'+(1+from/perSheet)+'.png'
 await sharp(bg).composite(pictures).png().toFile(resolve(dir,out))
 console.log(out,batch[0].id,'–',batch.at(-1).id)
}
