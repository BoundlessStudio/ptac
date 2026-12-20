// Freeze and check only the local simulator's own journey backups. No profile,
// browser cookies, credentials, file paths or other local storage in the archive.
import {createHash} from 'node:crypto'
import {readdirSync,existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {restoreSave,validSave,encodeSave} from '../src/saves.js'
import {slotKey,sameSave} from '../src/save-slots.js'
import {firstHuntTip} from '../src/campaign.js'
import {auto,plan} from '../src/ai.js'
import {replacements,sendReplacement} from '../src/combat.js'

// Keep the three-starter 2.0 collection immutable. Add a second archive
// from the four-starter beta with --community --record after a full run.
const community=process.argv.includes('--community')
const out='.work/kanto/backup-tests',file=join(out,community?'v21.json.gz':'v2.json.gz')
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const json=f=>JSON.parse(readFileSync(f,'utf8'))
const count={completed:0,tower:0,active:0,decisions:0,starts:0,restored:0}
const readArg=key=>process.argv.includes('--'+key)
const complete=readArg('complete')
function capture(){
 const root='.work/adventure',entries=new Map()
 for(const d of readdirSync(root,{withFileTypes:true})){
  if(!d.isDirectory())continue
  const folder=join(root,d.name)
  for(const name of readdirSync(folder).sort()){
   if(name!=='checkpoint.json'&&!/^stage-[a-z0-9-]+\.json$/.test(name))continue
   const data=json(join(folder,name))
   const save=name==='checkpoint.json'?JSON.parse(data.state.origins[0].localStorage.find(p=>p.name===slotKey(1)).value):data
   assert.ok(validSave(save),d.name+'/'+name)
   entries.set(digest(save),save)
  }
 }
 assert.ok(entries.size,'Use tests/adventure.mjs --milestones first.')
 const arr=[]
 for(const [hash,save] of entries)arr.push({hash,save,after:check(save)})
 mkdirSync(out,{recursive:true})
 writeFileSync(file,gzipSync(JSON.stringify({format:1,entries:arr})),{flag:'wx'})
}
// Check decisions on a copy and keep campaign settlement outside this test.
// Pending wins and dialogue must remain at the same point without awarding twice.
function check(save,quake){
 const wire=encodeSave(save)
 assert.ok(wire)
 const restored=restoreSave(JSON.parse(wire))
 const expected=structuredClone(save)
 // Existing battle positions, opponents and capture rolls stay intact.
 // Only the instruction to miss two turns is retired on old first outings.
 if(expected.b?.berryLure){
  assert.equal(expected.ctx.expedition.place,'viridian')
  delete expected.b.berryLure
  expected.ctx.expedition.setup=firstHuntTip
 }
 assert.deepEqual(restored,expected)
 const next=encodeSave(restored)
 assert.ok(sameSave(save.b?.berryLure?encodeSave(expected):wire,next))
 assert.deepEqual(restoreSave(JSON.parse(next)),expected)
 assert.equal(restoreSave({...restored,journey:'previous'}),null)
 const {c,b}=restored
 if(c.ending)count.completed++
 if(b&&!b.end)count.active++
 if(!c.badges.length)count.starts++
 if(restored.towerDraft||restored.ctx?.kind==='tower')count.tower++
 // Try the same series of decisions on every later check. This catches a
 // change to levels, items, status timing, AI or the random stream on load.
 for(let i=0;i<6&&b&&!b.end;i++){
  if(quake?.[3]===i){
   assert.equal(b.mode,quake[2])
   assert.equal(plan(b).m.name,'Earthquake')
  }
  const before=digest(b)
  if(b.replacement)assert.ok(sendReplacement(b,replacements(b)[0].uid))
  else auto(b)
  assert.notEqual(digest(b),before)
  count.decisions++
 }
 count.restored++
 return digest(restored)
}
if(readArg('record')){
 assert.ok(!existsSync(file),'The existing set is immutable. Use it for comparison.')
 capture()
 for(const key of Object.keys(count))count[key]=0
}
const {format,entries}=JSON.parse(gunzipSync(readFileSync(file)))
assert.equal(format,1)
assert.ok(entries.length)
assert.equal(new Set(entries.map(e=>e.hash)).size,entries.length)
// Paired six-action checksums for the four pre-update wild suspensions.
// The originals are immutable. Three Viridian hunts now react immediately
// and the Vermilion group now remembers previous decisions and positions.
const reviewed={
 "2e532c666d1a6d9164d8710759c4bd98d009016e32786f8229223e5ab3589185": [
  "e3f8feb5b147f75c36b7ca822e602fe5620297272ed01300de90d59ac3b034db",
  "3d216f36cba0ade66c27bed394f4f3912a334730b00a8fc2e405ca7d79114a7b"
 ],
 "7e120a382220754a7052d785d1b487103aecc656b2dfa4f7016cac19fa4b6727": [
  "88ebd73311196c0c2d39d31d0ed4f8b515eb58e44244eb64da97844fc4255070",
  "706b7eafe8f50abae50b540b070d085a213c0083bad65485714ad9df3cd6779f"
 ],
 "25c4b27a16d3d22bcff7dfd5ea797697cf7744665549e2a083f3053ca6e68a58": [
  "ffad981ea9953b91edfc2b0163417771a74601967a8b53a2aaa6bb59ad02edad",
  "f556f0222fefde849f9c4425b81aad61571d28be3f58343e23ebe5b8ff3f1d42"
 ],
 "de6134d1c355bac834e15038c1a3e2b646b45efade4d843d6e0f97aece93dd43": [
  "7d99191da6e8689ef3ab9811f1b262a56bcda405321a720e42b8c1b8da0b9eed",
  "90d54a2b46c7eb97e8a9a61579c05d5f899ab715f0bb2785c71d3eb5532a0a67"
 ]
}
// With no risk of hitting its own user, Earthquake now beats the
// previous move for these six suspended opponents. Confirm the move,
// its exact decision index and the state at the end of the replay.
const quakes={
 "edcb0db360324df542648896f8ad5487fbe752c6306bbaa2910a85c512f9e2d7": [
  "51138b6f2c62322d6005d04f1059f660cc2930a7540a73ffe2b22c07ebd9cfa9",
  "815e3103f9328e31a29afcf4c102a208b6864462b7cd1ebc0612201c12570b52",
  "Story", 3
 ],
 "12ee72176234e25b74052c72fd36620a4b1387ef5efce179fe1c80b58c5cc0b0": [
  "bc121fed4da4aefb088b850f19478547b62ffb052609c5dd1f0f57eefa665999",
  "39ef1c3f78a6c572e1bc229acd19df4be48b25b09ddbf9b448ea4e14277845fb",
  "Story", 1
 ],
 "254d2f45f947fa37449ad2e4368176f9636cc8ca298d195fb9b8fe8fd6fba1bc": [
  "87fc2032e5e68962749a466a9d8b28d3c19649a9810c56ef5d6724f58a19ef34",
  "6092d773c52be045b59c8ec2cfd94234645a9eb89eaadb4ebb7253f385cfd21f",
  "League", 5
 ],
 "1198108b94cb6b334a107675154c6559388797df1d02ee22b971b34a9b6eaec8": [
  "6f5fa8b0b68db8b0e994b5d122a85256cd95e9230d1eae9355322c4de268ef1c",
  "f91e0a72885c43192bfc6ebd650a0f57f66f2b4a7e3a58712f95eb3708c0a5ae",
  "Story", 2
 ],
 "a57b118590982c4c7d40f8221f3104df66bc61f169bed9863fa4abe38c6c10f6": [
  "d1a8d71b8ea57deae6b9c067ae168c244ea89ea3686fd279c839b420d06db8ca",
  "64a4cc2c459f2f1d24c58d7ee034bc6d7c8ef34f52cd2a825caaddd022ffd3d7",
  "Story", 3
 ],
 "9aa41df123b544c4c94b683b57f83fe2a2494aedd6705edefc9208709a347f76": [
  "37323bc5917f70ca34f30e3452260b81c6e38635c6d38d07f046ba771c68425b",
  "7638a540029d50a190b6df9211b77e1f9fb451e28265816925caacbea6d4a5e0",
  "League", 4
 ]
}
for(const {hash,save,after} of entries){
 assert.equal(digest(save),hash)
 const updated=reviewed[hash]
 if(updated){
  assert.equal(save.b.mode,'Expedition')
  assert.ok(updated.includes(after),'unrecognized original '+hash)
 }
 const quake=quakes[hash]
 if(quake)assert.ok(quake.slice(0,2).includes(after),'unexpected original '+hash)
 assert.equal(check(save,quake),quake?.[1]||updated?.[1]||after,'Different continuation '+hash)
}
if(complete){
 assert.deepEqual([...new Set(entries.map(e=>e.save.c.trainer.first))].sort((a,b)=>a-b),community?[1,4,7,25]:[1,4,7])
 assert.deepEqual([...new Set(entries.map(e=>e.save.c.ending).filter(Boolean))].sort(),['League','Rescue','Research'])
 assert.ok(entries.some(e=>e.save.c.caught.length===151))
 assert.ok(count.tower&&count.starts&&count.decisions)
 if(community){
  const pika=entries.filter(e=>e.save.c.trainer.first===25)
  assert.ok(pika.some(e=>!e.save.c.badges.length),'Missing a Pikachu opening')
  assert.ok(pika.some(e=>e.save.b&&!e.save.b.end),'Missing a live Pikachu battle')
  assert.ok(pika.some(e=>e.save.c.ending&&e.save.c.caught.length===151),'Missing a complete collection with Pikachu')
 }
}
console.log('Kanto backup replay',count,'SHA-256',digest(entries))
