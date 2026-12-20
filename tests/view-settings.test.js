import assert from 'node:assert/strict'
import {test} from 'node:test'
import {savedView,startView,setView} from '../src/view-settings.js'

const defaults={angle:.507,pitch:.58,zoom:1,x:0,y:0}
test('Store angle, pitch and zoom but never drift, pan, camera animation or malformed values',()=>{
 const state={rememberView:true}
 const view={angle:Math.PI*8+.54,pitch:1.52,x:.46,y:-.3,zoom:2.3}
 assert.ok(setView(state,view,'zoom'))
 assert.ok(Math.abs(state.camera.angle-.54)<1e-7)
 assert.deepEqual(startView(state,true,false),{...view,angle:state.camera.angle,x:0,y:0})
 assert.deepEqual(startView(state,false,true),defaults)
 assert.deepEqual(startView({...state,rememberView:false},false,false),defaults)
 const expected=state.camera
 for(const bad of [{angle:'4'},{pitch:null},{pitch:.3},{pitch:1.88},{angle:NaN},{angle:Infinity},{zoom:.41},{zoom:2.7},{zoom:NaN}]){
  assert.equal(savedView({...view,...bad}),undefined)
  assert.equal(setView(state,{...view,...bad},'zoom'),false)
  assert.equal(state.camera,expected)
 }
 assert.equal(savedView(null),undefined)
 assert.ok(!setView({rememberView:false},view,'zoom'))
 assert.ok(setView(state,view,'reset'))
 assert.ok(!state.camera)
 assert.deepEqual(startView(state,true,false),defaults)
})
test('Pinch stays the preference after automatic framing and orientation changes. A desktop view has its own minimum zoom',()=>{
 const s={rememberView:true}
 setView(s,{...defaults,zoom:2.25},'orbit')
 assert.equal(s.camera.zoom,1)
 setView(s,{...defaults,zoom:.42},'zoom')
 setView(s,{...defaults,zoom:1,angle:.83},'orbit')
 assert.equal(startView(s,true,false).zoom,.42)
 assert.equal(startView(s,false,false).zoom,.64)
 assert.equal(startView(s,true,false).angle,.83)
})
