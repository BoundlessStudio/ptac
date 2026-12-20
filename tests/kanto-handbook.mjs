// Validate the printable design alongside the edition players can browse.
// The source screenshot is taken in a normal offline game by tests/offline.mjs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {unzipSync,strFromU8} from 'fflate'
import {moves,moveTiming} from '../src/rules.js'
import {saveTag} from '../src/saves.js'
import {assertKanto} from './kanto-text.mjs'
const source=read('GAME_DESIGN.md','utf8')
const doc=unzipSync(read('Pokemon_Tactics_Game_Design.docx'))
const xml=strFromU8(doc['word/document.xml'])
const plain=xml.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
const screenshot=read('preview/kanto/route1-practice.png')
assert.ok(Object.entries(doc).some(([k,v])=>k.startsWith('word/media/')&&screenshot.equals(v)),'Refresh the embedded Route 1 screenshot in the Word document')
assert.doesNotMatch(plain,/\]\(/)
const counts=Object.values(moves).reduce((o,m)=>{const k=moveTiming(m);o[k]=(o[k]||0)+1;return o},{})
for(const [edition,text] of [['Word edition',plain],['Game design',source]]){
 assertKanto(text,edition)
 for(const expected of ['Kanto Journey','Pikachu’s Iron Tail','Menu → Game modes → Route 1 practice',
  'Snorlax 26 HP and Golduck 62 HP','Battle stat stages','Heal a partner','Baton Pass','Clear Smog','Haze',
  'Existing Update 41 saves continue','save format '+saveTag.version,
  'the hidden shortcut to Viridian City','The museum exchange','a square beside it',
  'Contested rounds don’t count','Fixed damage stays the same','Helix or Dome Fossil',
  'One of '+counts.Instant+' instant moves','catalogue has '+Object.keys(moves).length+' entries']){
  assert.ok(text.includes(expected),edition+' missing '+expected)
 }
}
for(const path of ['PLAY.txt','TACTICS.md','COMBAT.md']){
 const txt=read(path,'utf8')
 assertKanto(txt,path)
 for(const move of ['Clear Smog','Haze'])assert.ok(txt.includes(move),path+' missing '+move)
}
console.log('Kanto handbook and opening controls, stat rules, supported saves, Route 1 forecast and attached image verified.',counts)
