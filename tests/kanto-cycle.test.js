import test from 'node:test'
import assert from 'node:assert/strict'
import {resetNotice,acknowledgeReset,markLesson,lessonKnown} from '../src/kanto/preferences.js'
import {placeEnding,landmarks} from '../src/kanto/atlas.js'
import {navigation} from '../src/kanto/world-ui.js'
import {need} from '../src/campaign.js'
import {requests,storyline} from '../src/story.js'
import {missionAt,unmet} from '../src/kanto/progress.js'
import {viridian} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'

test('Opening a new campaign acknowledges the reset once, keeps earlier saves intact and remembers lessons with or without storage',async t=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage})
 const data=new Map([['ptac-kanto-3-1','new campaign']])
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
 Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true})
 assert.equal(resetNotice(),false)
 for(const key of ['pwt-story-v2-1','pwt-story-v2-2','pwt-story-v2-3','ptac-kanto-2-1','ptac-kanto-2-2','ptac-kanto-2-3']){
  data.set(key,'beta data')
  assert.equal(resetNotice(),true)
  data.delete(key)
 }
 data.set('ptac-kanto-2-2','old campaign')
 assert.equal(lessonKnown('duel'),false)
 acknowledgeReset();markLesson('duel')
 assert.ok(lessonKnown('duel'));assert.equal(lessonKnown('relay'),false)
 assert.equal(resetNotice(),false)
 assert.equal(data.get('ptac-kanto-2-2'),'old campaign')
 assert.equal(data.get('ptac-kanto-3-1'),'new campaign')
 const later=await import('../src/kanto/preferences.js?reopen')
 assert.equal(later.resetNotice(),false)
 assert.ok(later.lessonKnown('duel'))
 later.markLesson('catch')
 later.acknowledgeReset()
 assert.ok(lessonKnown('catch'))
 Object.defineProperty(globalThis,'localStorage',{get(){throw Error('No access')},configurable:true})
 assert.equal(lessonKnown('relay'),false)
 markLesson('relay')
 assert.ok(lessonKnown('relay'))
 assert.equal(data.get('ptac-kanto-3-taught-relay'),undefined)
})
test('Directions on arrival, trip previews, prereqs and road signs avoid duplicate periods at all 59 destinations',()=>{
 const places=Object.values(landmarks)
 assert.equal(places.length,59)
 const start=viridian(25)
 assert.match(navigation(start,landmarks.silph),/more stops to Silph Co\.<\/p>/)
 for(const c of [start,postgame()]){
  for(const p of places){
   assert.equal(placeEnding(p),p.name.replace(/\.$/,'')+'.')
   if(c.place===p.id)continue
   assert.doesNotMatch(navigation(c,p),/\.\.(?!\.)|undefined/)
  }
  for(const q of [...storyline,...requests]){
   const ready=missionAt(c,q)
   for(const text of [need(c,ready),unmet(c,q),ready.details,ready.closing])if(text)assert.doesNotMatch(text,/Silph Co\.\.|undefined/)
  }
 }
})
