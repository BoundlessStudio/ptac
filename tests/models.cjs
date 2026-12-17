const data=require('../assets/manifest.json')
const {gunzipSync}=require('node:zlib')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
// Get the exact texture content from the supplied offline GLBs, independent
// of any loader's interpretation of materials or cached viewer state.
function referenceTextures(id){
 const js=readFileSync('assets/models/'+String(id).padStart(3,'0')+'.js','utf8')
 const glb=gunzipSync(Buffer.from(js.split('"')[1],'base64'))
 const end=20+glb.readUInt32LE(12)
 const {images,bufferViews,materials}=JSON.parse(glb.subarray(20,end))
 const hashes=images.map(im=>{
  const v=bufferViews[im.bufferView],start=end+8+(v.byteOffset||0)
  return createHash('sha256').update(glb.subarray(start,start+v.byteLength)).digest('hex')
 })
 return {hashes,textured:materials.filter(m=>m.pbrMetallicRoughness?.baseColorTexture).map(m=>m.name)}
}
const refs=Array.from({length:151},(_,i)=>referenceTextures(i+1))

const manifest=Array.from({length:151},(_,k)=>data[k+1])
require('./launch.cjs')(async({page,cmd,assert,snap})=>{
 await cmd('menu');await cmd('dex');await cmd('entry:1')
 await page.waitForFunction(()=>game.viewer?.actor)
 const {species,learnedAt}=await import('../src/roster.js')
 const {moves}=await import('../src/rules.js')
 const faults=[],samples=[]
 for(let start=1;start<=151;start+=10){
  const ids=Array.from({length:Math.min(10,152-start)},(_,k)=>start+k)
  const result=await page.evaluate(async ({keys,expected})=>{
   const faults=[],stats={models:0,runs:0,clips:0},frame=()=>new Promise(r=>requestAnimationFrame(r))
   const ready=async(id)=>{
    for(let n=0;n<600;n++){
     if(game.viewer.actor&&game.previewId===id)return
     await frame()
    }
    throw Error('Model failed to load '+id)
   }
   for(let id of keys){
    game.entry(id);await ready(id)
    if(document.querySelector('[data-opt=dexForm],[data-act=tryForm]'))faults.push([id,'selectable variant'])
    const a=game.viewer.actor,s=expected[id]
    const text=document.querySelector('.guide-layout').textContent
    const values=[...document.querySelectorAll('.dex-stat b')].map(e=>Number(e.textContent))
    if(String(s.base)!==String(values)||!text.includes('Total '+s.total))faults.push([id,'stat values',values])
    if(![s.genus,s.height,s.weight,s.passive].every(k=>text.includes(k)))faults.push([id,'measurements or ability'])
    if(/undefined|NaN/.test(text))faults.push([id,'invalid details'])
    await game.dispatch('dexTab:moves')
    const rows=[...document.querySelectorAll('.dex-moves .move-row')]
    if(rows.length!==s.moves.length||!s.moves.every(([name,category,lv],i)=>rows[i].textContent.includes(name)&&rows[i].textContent.includes(category)&&Number(rows[i].dataset.level)===lv))faults.push([id,'moves'])
    await game.dispatch('dexTab:family')
    if(!document.querySelector('.dex-family.selected')?.textContent.includes(s.name))faults.push([id,'family'])
    await game.dispatch('dexTab:stats')
    a.body.traverse(o=>{
     if(!o.isMesh||!o.material.isMeshStandardMaterial||!s.textured.includes(o.material.name))return
     if(!o.material.map?.image?.width||!o.material.map?.image?.height)faults.push([id,'missing texture',o.material.name])
    })
    stats.models++
    const motions=Object.keys(a.actions)
    if(!a.height||a.height<.09||a.height>1.48)faults.push([id,'height',a.height])
    if(!motions.includes('idle'))faults.push([id,'idle'])
    for(const m of motions){
     stats.clips++
     a.play(m,1,true,0);a.update(.5)
     a.body.updateMatrixWorld(true)
     if(m==='run'){
      stats.runs++
      const root=a.body.getObjectByName('origin')||a.body.getObjectByName('Origin')
      if(!root||Math.hypot(root.position.x,root.position.z)>.0001)faults.push([id,'drift',root?.position?.toArray()])
     }
     let ok=true
     a.body.traverse(obj=>{if(!obj.matrixWorld.elements.every(Number.isFinite))ok=false})
     if(!ok)faults.push([id,'motion',m])
    }
    a.play('idle',null,true,0);a.update(.08)
    await frame()
    if(game.viewer.gfx.info.render.triangles<12)faults.push([id,'empty'])
   }
   return {stats,faults,resources:{...game.viewer.gfx.info.memory}}
  },{keys:ids,expected:Object.fromEntries(ids.map(id=>{
   const s=species[id]
   return [id,{textured:refs[id-1].textured,name:s.name,base:s.base,total:s.base.reduce((a,b)=>a+b),genus:s.genus,height:s.height.toFixed(1)+' m',weight:s.weight.toFixed(1)+' kg',passive:s.passive,moves:s.learn.map((k,i)=>[k,moves[k].category,learnedAt(i,s)])}]
  }))})
  console.log(start,result.stats,result.resources)
  faults.push(...result.faults)
  samples.push(result)
 }
 const total=key=>samples.reduce((n,s)=>n+s.stats[key],0)
 console.log(total('models'),'models',total('clips'),'motion slots',total('runs'),'run cycles')
 assert.deepEqual(faults,[])
 assert.equal(total('models'),manifest.length)
 assert.equal(total('clips'),manifest.reduce((n,m)=>n+Object.keys(m.clips).length,0))
 assert.ok(samples.every(m=>m.resources.textures<250))
 const decoded=new Set(await page.evaluate(()=>Array.from(window.imageHashes)))
 const missing=refs.flatMap(({hashes},i)=>hashes.flatMap((h,n)=>decoded.has(h)?[]:[[i+1,n]]))
 assert.deepEqual(missing,[],'Missing decoded GLB images '+JSON.stringify(missing.slice(0,8)))
 console.log('Decoded all',refs.reduce((n,r)=>n+r.hashes.length,0),'source images from the 151 base models')
 const blocked=await page.evaluate(async()=>{
  const msg=await game.viewer.show(document.createElement('div'),651,false,[]).then(()=>'',e=>e.message)
  game.viewer.stop();game.entry(151)
  return msg
 })
 assert.match(blocked,/locked/i)
 await page.waitForFunction(()=>game.viewer?.actor&&game.previewId===151)
 await cmd('dex');await cmd('menu');await cmd('close')
 await snap('afterDex')
},1090,765,page=>page.addInitScript(()=>{
 const decode=window.createImageBitmap.bind(window)
 const results=window.imageHashes=new Set()
 window.createImageBitmap=async(image,...args)=>{
  const bitmap=await decode(image,...args)
  if(image instanceof Blob&&image.type.startsWith('image/')&&bitmap.width&&bitmap.height){
   const hash=await crypto.subtle.digest('SHA-256',await image.arrayBuffer())
   results.add(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join(''))
  }
  return bitmap
 }
}))

