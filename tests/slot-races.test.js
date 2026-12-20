import {test} from 'node:test'
import assert from 'node:assert/strict'
import {slotKey,sameSave,observeSlot,changedSlot,watchSlot,selectSlot,checkConfirmation} from '../src/save-slots.js'
const progress=(n=5,saved=12)=>JSON.stringify({journey:'kanto-3',version:4,saved,c:{progress:n}})
test('slot identity ignores just the timestamp of an otherwise identical Kanto journey',()=>{
 for(const [a,b] of [['',''],[undefined,null],[progress(),progress(5,45)],[progress(),JSON.stringify(JSON.parse(progress()),null,2)]])assert.ok(sameSave(a,b))
 for(const pair of [[progress(),null],[progress(),progress(6)],[progress(),'{'],['{"saved":1}','{"saved":4}'],[progress(),'null']])assert.ok(!sameSave(...pair))
})
function withSlot(t,initial){
 const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 t.after(()=>{
  if(storage)Object.defineProperty(globalThis,'localStorage',storage)
  else delete globalThis.localStorage
 })
 const data=new Map([[slotKey(1),initial]])
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>data.get(key)??null}})
 const messages=[],app={toast:m=>messages.push(m),saveMenu(){this.menu=true}}
 selectSlot(app,observeSlot(1))
 return {data,messages,app}
}
test('a changed or cleared slot pauses only that slot, once, before an automatic write',t=>{
 const {data,messages,app}=withSlot(t,progress())
 assert.equal(watchSlot(app),false)
 data.set(slotKey(2),progress(4))
 assert.equal(watchSlot(app),false)
 data.set(slotKey(1),progress(5,90))
 assert.equal(watchSlot(app),false)
 data.set(slotKey(1),progress(6))
 app.front=true
 assert.equal(watchSlot(app),false)
 app.front=false
 assert.equal(watchSlot(app),true)
 assert.equal(watchSlot(app),false)
 assert.equal(messages.length,1)
 assert.ok(!app.autosave&&app.slotConflict)
 selectSlot(app,observeSlot(2))
 assert.ok(!app.slotConflict&&app.autosave)
 data.clear()
 assert.equal(watchSlot(app),true)
 selectSlot(app,observeSlot(3),true)
 assert.ok(!app.slotConflict&&!app.autosave)
})
test('an overwrite confirmation belongs to one destination and one saved version and cannot be reused',t=>{
 const {data,messages,app}=withSlot(t,progress())
 assert.equal(changedSlot(null,1),true)
 app.confirmedSlot=observeSlot(1)
 assert.equal(checkConfirmation(app,2),undefined)
 assert.equal(app.menu,true)
 app.confirmedSlot=observeSlot(1)
 data.set(slotKey(1),progress(9))
 assert.equal(checkConfirmation(app,1),undefined)
 const latest=app.confirmedSlot=observeSlot(1)
 assert.equal(checkConfirmation(app,1),latest)
 assert.equal(checkConfirmation(app,1),undefined)
 assert.equal(messages.length,3)
})
test('blocked storage permits in-memory progress, then detects any conflicting durable save on recovery',t=>{
 const {app}=withSlot(t,progress())
 const previous=globalThis.localStorage
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('Storage blocked')}})
 const missing=observeSlot(1)
 selectSlot(app,missing)
 assert.equal(watchSlot(app),false)
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:previous})
 assert.equal(watchSlot(app),true)
})
