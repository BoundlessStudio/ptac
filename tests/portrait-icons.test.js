import {test} from 'node:test'
import {artFace} from '../src/icons.js'
import {person} from '../src/portraits.js'
import sharp from 'sharp'
import assert from 'node:assert/strict'
for(const [name,cols,rows,count,n] of [['cast',6,4,24,96],['faces',13,12,151,80],['shiny',13,12,151,80]])test(name+' icon crops use the same subject and color as each source portrait',async()=>{
 const icon=await sharp('assets/icons-'+name+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width,height}=icon.info
 assert.equal(width,cols*n)
 assert.equal(height,rows*n)
 const original=await sharp('assets/'+name+'.webp').resize(width,height).ensureAlpha().raw().toBuffer()
 // Ignore the 2px outer edge, where the source resize blends neighboring cells.
 // Compare colors after accounting for transparency in the cutout portraits.
 for(let tile=0;tile<count;tile++){
  const x0=tile%cols*n,y0=Math.floor(tile/cols)*n
  let sum=0,alpha=0
  for(let y=y0+2;y<y0+n-2;y++)for(let x=x0+2;x<x0+n-2;x++){
   const i=(y*width+x)*4,a=icon.data[i+3]/255,b=original[i+3]/255
   for(let j=0;j<3;j++)sum+=Math.abs(icon.data[i+j]*a-original[i+j]*b)
   sum+=Math.abs(a-b)*255
   alpha+=a
  }
  const label=name+' '+(tile+1)
  assert.ok(sum/4/(n-4)**2<8,label+' has the wrong color or slot')
  assert.ok(alpha/(n-4)**2>.45,label+' is missing')
  const markup=size=>name==='cast'?person(tile,size):artFace({id:tile+1,luminous:name==='shiny'},size)
  const small=markup(40),large=markup(162)
  assert.ok(small.includes('srcset="assets/icons-'+name+'.webp 1x, assets/'+name+'.webp 2x"'))
  for(const html of [small,large]){
   assert.ok(html.includes('left:'+(-100*(tile%cols))+'%;top:'+(-100*Math.floor(tile/cols))+'%'),label)
   assert.ok(html.includes('src="assets/'+name+'.webp"'),label)
  }
  assert.ok(!large.includes('icons-'))
 }
})
