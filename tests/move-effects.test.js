import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {moves,types} from '../src/rules.js'
import {choreography,moveStyles} from '../src/skill-style.js'
import {palettes} from '../src/fx-palette.js'
import {elementFX} from '../src/effects.js'
import {moveScene} from '../tools/move-scenes.mjs'

test('every learnable move has an explicit effect and a complete type palette',()=>{
 assert.deepEqual(Object.keys(palettes).sort(),[...types].sort())
 for(const palette of Object.values(palettes)){
  assert.equal(new Set(palette).size,4)
  for(const color of palette)assert.ok(Number.isInteger(color)&&color>=0&&color<=0xffffff)
 }
 assert.equal(Object.keys(moves).length,192)
 for(const {name,type} of Object.values(moves)){
  assert.ok(Object.hasOwn(moveStyles,name),name)
  const {style,impact,reaction,duration}=choreography({name,element:type})
  assert.equal(style,moveStyles[name],name)
  assert.ok(impact>0&&impact<1&&reaction>0&&reaction<1&&duration>0,name)
 }
})

// Exercise the actual three.js effects without a browser. Ignore the two
// shared glow planes, which always match the type even on a mistyped attack.
test('primary materials and silhouettes distinguish commonly confused casts',async t=>{
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
 const cast=async name=>{
  const {b,ev,s}=moveScene(name)
  const field={b,models:new Map(),camera:new T.PerspectiveCamera(),scene:new T.Scene(),
   gfx:{getPixelRatio:()=>1},settings:{reduced:true},fxToken:1}
  const colors=new Set(),shapes=[]
  await elementFX(field,ev,s.duration,async(ms,tick)=>{
   for(const p of [.26,s.impact,.58]){
    tick(p)
    field.scene.traverseVisible(o=>{
     if(!o.isMesh||o.geometry.type==='PlaneGeometry'&&!o.isInstancedMesh)return
     const u=o.material.uniforms
     if(u?.body)colors.add(u.body.value.getHex())
     if(u?.base)colors.add(u.base.value.getHex())
     if(u?.rim)colors.add(u.rim.value.getHex())
     if(o.geometry.getAttribute('color')){
      const attr=o.geometry.getAttribute('color')
      for(let j=0;j<Math.min(attr.count,9);j++)colors.add(new T.Color().fromBufferAttribute(attr,j).getHex())
     }
     if(o.instanceColor){
      const color=new T.Color()
      for(let j=0;j<o.count;j++){
       o.getColorAt(j,color)
       colors.add(color.getHex())
      }
     }
     shapes.push([o.geometry.type,o.geometry.attributes.position.count,o.count].join('/'))
    })
   }
  })
  assert.equal(field.scene.children.length,0,name)
  return {colors,shapes}
 }
 const pairs=[
  ['Acid Spray','Flamethrower'],['Flash Cannon','Hyper Beam'],['Seed Bomb','Bubble'],
  ['Energy Ball','Bubble'],['Icy Wind','Heat Wave'],['Bug Buzz','Heat Wave'],
  ['Electroweb','Vine Wall'],['Sludge Wave','Surf'],['Poison Fang','Fire Fang']
 ]
 for(const [first,other] of pairs){
  const a=await cast(first),b=await cast(other)
  // A natural seed husk, a gold web and a sawtoothed wave use leaf
  // colours or highlights. Their hue still has to match the element.
  const target=new T.Color(palettes[moves[first].type][1]).getHSL({}).h
  assert.ok([...a.colors].some(value=>{
   const {h,s}=new T.Color(value).getHSL({})
   return s>.35&&Math.abs(target-h)<.061
  }),first+' missing its type colour')
  assert.ok(!a.colors.has(palettes[moves[other].type][1]),first+' borrowed '+other+' colours')
  assert.notDeepEqual(a.shapes,b.shapes,first+' and '+other)
 }
 for(const [first,other] of [['Energy Ball','Seed Bomb'],['Mystical Fire','Flame Burst'],
  ['Flamethrower','Blast Burn'],['Swords Dance','Dragon Dance'],['Air Slash','Scratch'],
  ['Tail Whip','Wrap'],['Glare','Detect'],['Haze','Blizzard'],['Fake Tears','Shadow Ball'],['Bubble','Water Pulse']]){
  assert.notDeepEqual((await cast(first)).shapes,(await cast(other)).shapes,first+' and '+other)
 }
})
