// Cycle the same three actors through all forms. A transformed shiny Ditto,
// ordinary Mew and the source must be able to animate independently.
const manifest=require('../assets/manifest.json')
require('./launch.cjs')(async({page,wait,assert})=>{
 const {field}=await import('./combat-fixture.mjs')
 const {newCampaign}=await import('../src/campaign.js')
 const {ids}=await import('../src/roster.js')
 const {transform,revert}=await import('../src/transform.js')
 const setup=id=>{
  const f=field({team:[132,151],enemy:[id],level:30})
  f.u.i=46;f.g.i=50;f.v.i=48
  f.u.luminous=true
  return f
 }
 const cases=ids.filter(id=>id!==132).map(id=>{
  const {u,g,v,b}=setup(id)
  assert.ok(transform(u,v)&&transform(g,v))
  const copied=structuredClone(b.units)
  revert(u);revert(g)
  return {id,copied,home:b.units}
 })
 await page.evaluate(async({b,c})=>{
  game.settings.reduced=true;game.settings.sound=false
  game.c=c;await game.start(b,{main:0,read:true},true)
 },{b:setup(1).b,c:newCampaign(42)})
 await wait(()=>game.ready&&game.player()&&!game.page&&!game.acting)
 let tested=0
 for(let start=0;start<cases.length;start+=10){
  const rows=await page.evaluate(async batch=>{
   const f=game.stage,b=game.b,rows=[]
   for(const {id,copied,home} of batch){
    for(const units of [copied,home]){
     const changed=units===copied
     b.units=units
     await f.sync()
     const actors=units.map(u=>f.models.get(u.uid))
     const skins=new Set()
     const fail=msg=>{throw new Error('Transform #'+id+' '+(changed?'copy':'revert')+' '+msg)}
     if(f.models.size!==3||f.labels.querySelectorAll('.unit-hp').length!==3)fail('left extra actors or labels')
     if(f.labels.querySelectorAll('.form-tag').length!==(changed?2:0))fail('wrong form tags')
     if(changed&&actors.some(a=>a.height!==actors[2].height||a.radius!==actors[2].radius))fail('wrong battlefield size')
     for(const [i,a] of actors.entries()){
      const v=units[i],p=a.root.position,anchor=f.anchor(v)
      if(a.model!==(changed?id:v.id)||a.u!==v||a.root.parent!==f.scene||!a.hp.isConnected)fail('incorrect actor')
      if(!!a.glint!==!!v.luminous)fail('wrong shiny effect')
      if(Math.hypot(p.x-anchor.x,p.z-anchor.z)>.001||!Number.isFinite(p.y))fail('off tile')
      const clip=['cast','melee','idle'][i]
      if(!a.actions[clip])fail('missing '+clip)
      a.play(clip,.9,i===2);a.update(.12)
      if(!await a.ready)fail('optional library unavailable #'+a.model)
      const keys=['walk','eat','look','shake','release'].filter(k=>a.actions[k])
      if(!keys.length)fail('empty rig')
      const action=keys[i%keys.length]
      a.play(action,.86);a.update(.14)
      if(a.motion!==action||a.root.parent!==f.scene||Math.hypot(p.x-anchor.x,p.z-anchor.z)>.001)fail('incorrect pose '+action)
      let triangles=0,rig
      a.body.traverse(m=>{
       if(!m.isSkinnedMesh||m.parent.isSkinnedMesh)return
       triangles+=m.geometry.index.count/3
       rig??=m.skeleton.bones[0]
      })
      if(!rig||skins.has(rig))fail('missing or shared skeleton')
      skins.add(rig)
      rows.push({id:a.model,triangles})
     }
     await new Promise(requestAnimationFrame)
    }
   }
   return rows
  },cases.slice(start,start+10))
  for(const {id,triangles} of rows)assert.equal(triangles,manifest[id].triangles,'Mesh detail of #'+id)
  tested+=rows.length/6
 }
 assert.equal(tested,150)
 console.log('Ditto and Mew displayed and reverted all '+tested+' eligible forms, with independent animation rigs, full meshes, size, shiny effects and labels.')
},1440,900)
