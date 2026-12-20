// Game UI only. At icon sizes, fine lines in the cast and markings on
// the model portraits can alias in WebKit. Pre-filter each cropped tile
// separately so the next character's colors cannot bleed into its edge.
import assert from 'node:assert/strict'
import sharp from 'sharp'

for(const [name,cols,rows,n] of [['cast',6,4,96],['faces',13,12,80],['shiny',13,12,80]]){
 const input=await sharp('assets/'+name+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width,height,channels}=input.info
 const side=width/cols
 assert.ok(Number.isInteger(side)&&height===side*rows&&side>n&&channels===4)
 const pieces=[]
 for(let r=0;r<rows;r++){
  const row=await Promise.all(Array.from({length:cols},async(_,col)=>{
   const tile=await sharp(input.data,{raw:{width,height,channels}})
    .extract({left:col*side,top:r*side,width:side,height:side})
    .resize(n,n).raw().toBuffer()
   return {input:tile,raw:{width:n,height:n,channels},left:col*n,top:r*n}
  }))
  pieces.push(...row)
 }
 const out=await sharp({create:{width:n*cols,height:n*rows,channels,background:'#00000000'}})
  .composite(pieces).webp({quality:94,alphaQuality:100}).toFile('assets/icons-'+name+'.webp')
 console.log(name,out.width,out.height,out.size)
}
