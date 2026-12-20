// Pack the supplied map and transparent cast into two browser textures.
// No external requests or runtime image processing are required.
import sharp from 'sharp'
import {readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder='art/kanto/'
const portraits=readdirSync(folder).filter(n=>/^\d\d-.*\.png$/.test(n)).sort()
assert.equal(portraits.length,24)
// Keep hair, headwear and shoulders clear of the brass UI frame.
// Two source cuts (Koga and Giovanni) reach the very top of their PNG.
const side=320,margin=7,inner=side-margin*2
const tiles=await Promise.all(portraits.map(async(file,i)=>{
 const source=sharp(folder+file)
 const {width,height,hasAlpha}=await source.metadata()
 assert.ok(width>200&&height>200,file)
 assert.ok(hasAlpha,file)
 // The Elite Four cuts have five extra rows of near-transparent matte.
 // Find the baseline in alpha so every shoulder meets the card edge.
 const a=await source.clone().extractChannel('alpha').raw().toBuffer()
 const last=Math.floor(a.findLastIndex(v=>v>=128)/width)+1
 assert.ok(last>=height-8&&last<=height,file+' baseline')
 source.extract({left:0,top:0,width,height:last})
 return {left:i%6*side+margin,top:Math.floor(i/6)*side+2*margin,input:await source.resize(inner,inner,{fit:'contain',position:'bottom',background:'#00000000'}).png().toBuffer()}
}))
const sheet=sharp({create:{width:6*side,height:4*side,channels:4,background:'#00000000'}}).composite(tiles)
const atlas=sharp(folder+'kanto.png')
const result=await Promise.all([
 sheet.clone().webp({quality:92,alphaQuality:96}).toFile('assets/cast.webp'),
 atlas.clone().resize(3840).webp({quality:90,effort:5}).toFile('assets/atlas.webp'),
 // Constrained devices can use the same artwork with fewer decoded pixels.
 atlas.clone().resize(1920).webp({quality:88}).toFile('assets/atlas-night.webp')
])
console.log(result.map(({width,height,size})=>({width,height,size})))
