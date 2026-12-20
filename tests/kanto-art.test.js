import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {cast} from '../src/story.js'
import {person,portraitRole} from '../src/portraits.js'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const files=readdirSync('art/kanto').filter(s=>/^\d\d-.+\.png$/.test(s)).sort()
test('The approved open Kanto map and all 24 transparent portrait originals are intact',async()=>{
 const original=readFileSync('art/kanto/kanto.png')
 assert.equal(sha(original),'b11beec28e4e268bac09d1128cc5f5fd52b1745bba3f6afac0852a6e6236538b')
 for(const [file,width] of [[original,6144],['assets/atlas.webp',3840],['assets/atlas-night.webp',1920]]){
  const meta=await sharp(file).metadata()
  assert.deepEqual([meta.width,meta.height],[width,width*2/3])
 }
 assert.equal(files.length,24)
 assert.equal(cast.length,files.length)
 const pngs=files.map(name=>readFileSync('art/kanto/'+name))
 assert.equal(sha(Buffer.concat(pngs)),'54911699f599190e90bbcc1dfc697aacf6fb70095e332290974596129a547a20')
 for(const image of pngs)assert.ok((await sharp(image).metadata()).hasAlpha)
})
test('Keep every icon in its own slot, padded above the hair and aligned at the shoulders',async()=>{
 const roles=['research','trainer','rescue','rescue',...Array(8).fill('gym'),'research','rescue','trainer','trainer',...Array(4).fill('rocket'),...Array(4).fill('league')]
 for(const [name,n] of [['cast',320],['icons-cast',96]]){
  const {data,info}=await sharp('assets/'+name+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height,info.channels],[6*n,4*n,4])
  const slots=new Set()
  for(let i=0;i<24;i++){
   const x=i%6*n,y=Math.floor(i/6)*n
   const rows=Array.from({length:n},(_,r)=>data.subarray(((y+r)*6*n+x)*4,((y+r)*6*n+x+n)*4))
   slots.add(sha(Buffer.concat(rows)))
   const mask=rows.map(row=>row.filter((v,k)=>k%4===3&&v>50).length)
   const top=mask.findIndex(v=>v>0)
   assert.ok(top>=n*.03&&top<=n*.11,files[i]+' headroom '+top+' / '+n)
   assert.ok(mask.slice(n-3).some(v=>v>n*.5),files[i]+' shoulders')
   assert.ok(rows.every(r=>r[3]<20&&r.at(-1)<20),files[i]+' sheet seam')
   assert.equal(portraitRole(i),roles[i])
   assert.ok(person(i,38).includes('aria-label="'+cast[i][0]+'"'))
  }
  assert.equal(slots.size,24)
 }
})
