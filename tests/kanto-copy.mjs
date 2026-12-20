// Exercise the *resolved* words, not just the dialogue tables. This samples
// the state on the map and at the mission, on the field and after the win.
// Journey fixtures use scripted results. The separate story trips play them.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {journeySnapshots} from './quest-snapshots.mjs'
import {assertKanto,assertKantoTitle} from './kanto-text.mjs'
import {directory,callInfo,contactRequests,primarySender,requestJob,rememberCall} from '../src/community/contacts.js'
import {newBook} from '../src/community/records.js'
import {adviceFor,topics} from '../src/kanto/advice.js'
import {fieldLines} from '../src/kanto/field-lines.js'
import {closingLine} from '../src/kanto/plot.js'
import {unmet} from '../src/kanto/progress.js'
import {questReward} from '../src/kanto/mission-guide.js'
import {taskRules,taskText} from '../src/task-rules.js'
import {encounter} from '../src/campaign.js'
import {active} from '../src/combat.js'
import {fieldTask} from '../src/kanto/battle-advice.js'

const records=new Map(),people=new Set(),letters=new Set(),answers=new Set()
const liveAnswers=new Set(),menus=new Set(),fieldMenus=new Set()
let events=0,states=0,fields=0,fieldCalls=0
function checkField(c,b,ctx,source){
 const before=JSON.stringify([c,b,ctx]),objective=fieldTask(b)
 fields++
 for(const id of directory(c)){
  const info=callInfo(c,id,{b,actor:active(b),topic:'Tactics',ctx})
  fieldCalls++
  assert.equal(info.place,undefined,source+' · no travel from the field')
  assert.ok(!info.job,source+' · no new invitations mid-fight')
  assert.ok(info.questions.some(([,a])=>a.includes(objective.next)),source+' · '+id+' current task')
  assert.doesNotMatch(info.text,/Come to|Meet me on|Bring .* to Oak|when you get here|practice field/i,source)
  log('in battle',source+' '+info.name,info.text)
  for(const [question,answer] of info.questions){
   fieldMenus.add([id,question].join(' · '))
   liveAnswers.add([id,question,answer].join(' · '))
   log('field question',source+' '+info.name,question)
   log('field answer',source+' '+info.name,answer)
  }
 }
 for(const topic of ['Journey',...Object.keys(topics)])log('field advice',source+' '+topic,adviceFor(c,topic,{b,actor:active(b)}).text)
 assert.equal(JSON.stringify([c,b,ctx]),before,source+' · field call changed combat')
}
function log(tag,source,copy){
 assert.ok(copy&&typeof copy==='string'&&copy.trim(),tag+' · '+source+' · '+String(copy))
 const text=copy.replace(/\s+/g,' ').trim()
 events++
 if(!records.has(text))records.set(text,{tag,source,text})
}
function calls(c,source){
 states++
 const before=JSON.stringify(c)
 for(const id of directory(c)){
  people.add(id)
  const info=callInfo(c,id)
  assert.equal(info.id,id)
  if(info.job)assert.equal(unmet(c,info.job),'',source+' · '+id+' · '+info.job.key)
  log('contact',source+' '+info.name,info.text)
  const already=new Set()
  for(const [question,answer] of info.questions){
   assert.ok(!already.has(question),source+' '+id+' '+question)
   already.add(question)
   menus.add([id,question].join(' · '))
   answers.add([id,question,answer].join(' · '))
   log('question',source+' '+info.name,question)
   log('answer',source+' '+info.name,answer)
  }
  for(const job of contactRequests(c,id)){
   const sender=primarySender(job)
   const book=newBook(),r=requestJob(c,book,id,job.key)
   if(!directory(c).includes(sender)){
    assert.ok(r.referral&&!book.messages.length)
    log('referral',source+' '+id+' '+job.key,r.q.title)
    continue
   }
   const m=book.messages[r.index]
   assert.equal(m.id,sender)
   assert.equal(m.mission,job.key)
   letters.add(job.key)
   log('letter',source+' '+sender+' '+job.key,m.text)
   const reply=rememberCall(c,book,sender,{from:m.key})
   assert.equal(reply.job?.key,job.key,source+' '+sender+' '+job.key)
   log('reply',source+' '+sender+' '+job.key,reply.text)
  }
 }
 for(const t of ['Journey',...Object.keys(topics)])log('Oak',source+' '+t,adviceFor(c,t).text)
 assert.equal(JSON.stringify(c),before,source+' · reading changed the campaign')
}
for(const [first,group,pick,order] of [
 [25,'Research',19,[0,1,2,3,4,5,6]], [4,'Rescue',69,[6,5,4,3,2,1,0]],
 [1,'League',19,[5,0,4,3,6,2,1]], [7,'Research',69,[2,4,1,6,5,0,3]]
]){
 const rows=journeySnapshots(first,group,pick,order)
 assert.equal(rows.length,122)
 for(const {key,remote,here,scene,ctx,after,q} of rows){
  const keyID=first+' '+key
  if(remote)calls(remote,keyID+' away')
  calls(here,keyID+' here')
  calls(after,keyID+' won')
  const b=encounter(here,ctx)
  checkField(here,b,ctx,keyID)
  for(const [id,line] of fieldLines(q,here,b))log('battle',keyID+' '+id,line)
  assertKantoTitle(scene.title,keyID)
  for(const k of ['title','details','branch','setup'])if(scene[k])log(k,keyID,scene[k])
  log('result',keyID,closingLine(scene)[1])
  const prize=questReward(here,scene)
  if(prize)log('reward',keyID,prize)
  log('brief',keyID,taskText(taskRules(scene)))
  log('objective',keyID,taskText(taskRules(b)))
 }
 const early=rows.find(x=>x.key==='relay').after
 for(const c of [early,rows.at(-1).after]){
  for(let id=1;id<=151;id++){
   for(const t of ['Tracking','Types','Evolution','Moves']){
    log('species',first+' '+id+' '+t,adviceFor(c,t,{id}).text)
   }
  }
 }
}
const list=[...records.values()]
if(process.argv.includes('--dump'))writeFileSync('.work/kanto/words.json',JSON.stringify(list,null,1))
assert.equal(people.size,14)
assert.ok(letters.size>=60,letters.size+' invitations')
assert.ok(answers.size>185,answers.size+' contact answers')
assert.equal(fields,122*4)
console.log({states,contacts:people.size,letters:letters.size,questions:menus.size,answers:answers.size,fields,fieldCalls,
 fieldQuestions:fieldMenus.size,fieldAnswers:liveAnswers.size,distinctPairs:new Set([...answers,...liveAnswers]).size,events,distinct:list.length})
const bad=/\b(?:undefined|NaN|null)\b|\[object Object\]|\$\{|\.{2}(?!\.)|[!?]\.|\s[,.!?]|\bin Route \d+|\bin (?:the (?:Pallet Town|Lavender Town|Vermilion City)|Power Plant|Safari Zone)\b|\bat the Mt\. Moon\b|\b(the|a|at|in|on|to|with|of|and|for|your) \1\b/
for(const {tag,source,text} of list){
 assertKanto(text,source)
 assert.doesNotMatch(text,/\b([A-Za-z]{2,})\s+\1\b/i,source+' · repeated word · '+text)
 assert.doesNotMatch(text,bad,source+' '+tag+' · '+text)
 assert.doesNotMatch(text,/\b[A-Z][a-z]+ (or|and) [A-Z][a-z]+ \1 [A-Z][a-z]+\b/,source+' · use a list')
}

// Count the actual lines once each, even when a contact repeats them across
// states. A reading-length flag invites review, it does not grade comprehension.
// Keep Mt. Moon, S.S. Anne and Sp. Atk together. The period in Sp. Atk at
// the end of a sentence can also be a real stop.
const sentences=list.flatMap(({source,text})=>text
 .replace(/\b(?:S\.S|Mt|Lt|Dr|Mr|Lv|St|Sp)\.(?=\s+\S)/g,s=>s.replaceAll('.',''))
 .replace(/\b(?:Def|Atk|Co)\.(?=\s+(?:[a-z\d−+⅓⅔]|[A-Z][a-z]+,))/g,s=>s.slice(0,-1))
 .split(/[.!?…]+/).map(s=>s.trim()).filter(Boolean)
 .map(line=>({source,line,words:line.split(/\s+/).filter(word=>/[\p{L}\p{N}]/u.test(word)).length})))
 .sort((a,b)=>b.words-a.words)
const longest=sentences[0]
console.log({
 fragments:sentences.length,medianWords:sentences[Math.floor(sentences.length/2)].words,
 above15:sentences.filter(s=>s.words>15).length,longest
})
