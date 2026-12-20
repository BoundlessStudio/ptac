import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {piece,songs,towns,jingles,encounterMusic,titleTheme} from '../src/music/catalog.js'
import {rate,recordings} from '../src/music/recordings.js'
import {volumeSettings,audioChannels} from '../src/audio-options.js'
import {Player,fanfare} from '../src/music/player.js'
import {joinLoop} from '../src/music/library.js'
import {riverSteps} from '../src/lesson.js'
import {regions} from '../src/boards.js'

test('Older preferences copy Effects to cries and interface once, preserving a deliberate mute',()=>{
 assert.deepEqual(volumeSettings(null),{music:.36,effects:.59,cries:.59,ui:.59})
 assert.deepEqual(volumeSettings({music:.57,effects:0}),{music:.57,effects:0,cries:0,ui:0})
 const migrated=volumeSettings({music:0,effects:.27})
 assert.deepEqual(Object.keys(migrated),Object.keys(audioChannels))
 assert.deepEqual(volumeSettings({...migrated,effects:1,ui:0}),{music:0,effects:1,cries:.27,ui:0})
 assert.deepEqual(volumeSettings({music:NaN,effects:-1,cries:2,ui:'bad'}),{music:.36,effects:0,cries:1,ui:0})
})

test('The supplied album, both performances of Route 209 and the two combat phases reach the runtime intact',()=>{
 const repertoire=songs.flatMap(s=>s.alternate?[s.id,s.id+'-night']:[s.id])
 assert.equal(towns.length,regions.length)
 assert.deepEqual(jingles,['catch','heal','evolve'])
 assert.equal(repertoire.length,32)
 assert.equal(new Set(repertoire).size,32)
 assert.equal(new Set(Object.values(recordings).map(t=>t.hash)).size,37)
 assert.deepEqual([...repertoire,...jingles,'showdown','encore'].sort(),Object.keys(recordings).sort())
 assert.equal(piece(titleTheme).title,'Route 209 - Daylight')
 assert.equal(piece(titleTheme,true).title,'Route 209 - After Dark')
 assert.equal(piece(titleTheme).loop,3)
 assert.equal(piece(titleTheme).duration,159)
 assert.equal(piece(titleTheme,false,true).duration,172.5)
 assert.equal(piece('opening').title,'The First Throw')
 for(const [key,t] of Object.entries(recordings)){
  const envelope=readFileSync('assets/music/'+key+'.js','utf8')
  const payload=/^document\.currentScript\.audio="([A-Za-z0-9+/=]+)";\s*$/.exec(envelope)
  assert.ok(payload,'Bad audio wrapper '+key)
  const data=Buffer.from(payload[1],'base64')
  assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),t.hash,key)
  assert.ok(data.length>=t.frames/rate*19000&&data.length<t.frames/rate*21000,key)
  if(jingles.includes(key)||key==='finale'){
   assert.equal(t.loopStart,null)
   assert.equal(t.loopEnd,null)
   continue
  }
  const night=key.endsWith('-night'),id=key.replace(/-night$/,'')
  const loop=piece(id,night),album=piece(id,night,true)
  assert.equal(loop.key,key)
  assert.ok(t.loopStart>0&&t.loopEnd>t.loopStart&&t.loopEnd<=t.frames)
  assert.equal(loop.loop,t.loopStart/rate)
  assert.equal(loop.duration,t.loopEnd/rate)
  assert.equal(album.loop,null)
  if(repertoire.includes(key))assert.ok(album.duration>loop.duration)
  if(night)assert.notEqual(album.title,piece(id).title)
 }
})

function fixture(){
 const sources=[]
 const ctx={currentTime:0,sampleRate:48000,
  createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}},connect(){},disconnect(){}}),
  createBufferSource:()=>({connect(){},disconnect(){},stop(t){this.end=t},start(at,offset){this.at=at;this.offset=offset;sources.push(this)}})}
 const get=async song=>({sampleRate:rate,length:recordings[song.key].frames,duration:recordings[song.key].frames/rate})
 const player=new Player(ctx,{},{get})
 return {ctx,sources,player}
}

test('One native loop keeps time through a suspended frame loop and repeats only the phrase',async()=>{
 const {ctx,player,sources}=fixture()
 await player.play(titleTheme)
 const start=player.zero
 assert.equal(sources.length,1)
 assert.ok(sources[0].loop)
 assert.equal(sources[0].loopStart,3)
 assert.equal(sources[0].loopEnd,159)
 for(const [elapsed,pos] of [[.1,.1],[158.9,158.9],[159,3],[315,3],[325.3,13.3]]){
  ctx.currentTime=start+elapsed
  assert.ok(Math.abs(player.position-pos)<1e-5)
 }
 assert.equal(sources.length,1)
 assert.equal(player.zero,start)
 await player.play(titleTheme,false,19,true)
 assert.ok(!sources[1].loop)
 assert.equal(sources[1].offset,19)
 ctx.currentTime+=200
 assert.equal(player.position,172.5)
})

test('The decoded loop blend leads into the exact pickup, with independent stereo channels',()=>{
 const song=piece('route209')
 for(const sampleRate of [44100,48000]){
  const length=Math.round(song.duration*sampleRate)
  const channels=[new Float32Array(length),new Float32Array(length)]
  const pcm={sampleRate,length,numberOfChannels:2,getChannelData:c=>channels[c]}
  channels[0][3*sampleRate-1]=.5
  channels[1][3*sampleRate-1]=-.25
  joinLoop(pcm,song)
  assert.equal(channels[0].at(-1),.5)
  assert.equal(channels[1].at(-1),-.25)
 }
})

test('Late decodes cannot start cancelled tracks, replace a newer selection or play a muted effect',async()=>{
 const {ctx,player,sources}=fixture()
 let done
 const pending=new Promise(resolve=>{done=resolve})
 const get=player.library.get
 player.library.get=song=>song.id==='battle'?pending:get(song)
 const first=player.play('battle')
 const second=player.play('lesson')
 const winner=player.play('wild')
 done({})
 assert.deepEqual(await Promise.all([first,second,winner]),[false,false,true])
 assert.equal(player.song.id,'wild')
 assert.equal(sources.length,1)
 const muted=player.play('battle')
 player.stop()
 assert.equal(await muted,false)
 let played=false
 const fx=fanfare(ctx,{},'catch',{get},()=>{played=true},()=>{})
 fx.stop()
 await fx.ready
 assert.equal(played,false)
 assert.equal(sources.length,1)
})

test('The full finale changes at 1:30 and a long fight enters the last phase on the next 96 BPM beat',async()=>{
 const {ctx,player,sources}=fixture()
 assert.equal(piece('finale').title,'One Last Throw')
 assert.equal(piece('finale').duration,181.8)
 assert.equal(piece('showdown').duration,90)
 assert.equal(piece('showdown').bpm,96)
 assert.equal(piece('encore').bpm,96)
 assert.equal(songs.filter(s=>['finale','showdown','encore'].includes(s.id)).length,1)
 await player.play('showdown')
 const start=player.zero
 ctx.currentTime+=134.68
 await player.play('encore')
 const beat=60/player.song.bpm
 assert.ok(player.zero>=ctx.currentTime+.021&&player.zero<ctx.currentTime+beat+.023)
 const distance=(player.zero-start)/beat
 assert.ok(Math.abs(distance-Math.round(distance))<.00001)
 assert.equal(sources[1].at,player.zero)
 assert.equal(sources[1].offset,0)
 assert.ok(sources[0].end>=player.zero&&sources[0].end<player.zero+.02)
 assert.equal(sources[1].loopStart,2.5)
 assert.equal(sources[1].loopEnd,82.5)
})


test('The lesson, opponents, urgency and result choose the appropriate music',()=>{
 const choose=(b,ctx={},gym=false,critical=false)=>encounterMusic(b,ctx,gym,critical,riverSteps.length)
 for(let i=0;i<riverSteps.length;i++)assert.equal(choose({practice:true,lesson:i,wild:true}),'lesson')
 assert.equal(choose({practice:true,lesson:riverSteps.length}),'victory')
 for(const tutorial of ['duel','catch','catch2','relay'])for(const end of [undefined,'win','loss']){
  assert.equal(choose({tutorial,end,wild:true},{intro:true},false,true),titleTheme)
 }
 assert.equal(titleTheme,'route209')
 assert.equal(choose({tutorial:'forest'}),'battle')
 assert.equal(choose({wild:true}),'wild')
 assert.equal(choose({wild:false}),'battle')
 assert.equal(choose({},{intro:true}),'prep')
 assert.equal(choose({},{intro:true,read:true},true),'gym')
 assert.equal(choose({},{kind:'gym'}),'gym')
 assert.equal(choose({wild:true},{},false,true),'danger')
 assert.equal(choose({objective:'boss',wild:true},{},false,true),'boss')
 assert.equal(choose({end:'win',objective:'boss'}),'victory')
 assert.equal(choose({end:'loss',wild:true}),'defeat')
})

test('The rival’s anthem changes key for the last two partners and respects results and other encounters',()=>{
 const q={league:4},team=Array.from({length:6},()=>({side:1,hp:90}))
 const b={objective:'duel',units:[{side:0,hp:20},...team]}
 const song=(ctx=q)=>encounterMusic(b,ctx,false,true,riverSteps.length)
 assert.equal(song({...q,intro:true}),'prep')
 for(const [n,u] of team.entries()){
  assert.equal(song(),n<4?'showdown':'encore')
  u.hp=0
 }
 b.objective='boss'
 assert.equal(song({side:25}),'boss')
 assert.equal(song({kind:'sandbox'}),'boss')
 b.end='loss'
 assert.equal(song(),'defeat')
 b.end='win'
 assert.equal(song(),'victory')
})

test('Both arrangements use Kanto artwork. Studio names stay available to the importers only',async()=>{
 const {studioTitle,releaseTitle}=await import('../tools/studio.mjs')
 const {coverArt}=await import('../src/music/covers.js')
 const {landmarks}=await import('../src/kanto/atlas.js')
 const {statSync}=await import('node:fs')
 const relabel={strand:'Vermilion',range:'Mt. Moon',fen:'Lavender',isles:'Cinnabar',reach:'Indigo',crown:'Saffron',winter:'Seafoam',vale:'Pallet',encore:'Champion',showdown:'Champion',boss:'Legend',gym:'Badges'}
 const oldNames=new Set(),names=new Set()
 for(const [id,r] of Object.entries(recordings)){
  const stem=id.replace(/-night$/,'')
  const source=studioTitle(id,r.title)
  assert.equal(releaseTitle(id,source),r.title)
  oldNames.add(source)
  names.add(r.title)
  if(relabel[stem])assert.ok(r.title.includes(relabel[stem]),id+' '+r.title)
  assert.doesNotMatch(r.title,/saltglass|redspire|lantern fen|ember island|the hollow crown|empty throne|keeper wakes|worldheart/i)
  const {art,x,y,no,night}=coverArt(id)
  assert.ok(no>=1&&no<=151&&statSync('assets/'+art+'.webp').size>10000)
  assert.ok(x>=0&&x<=100&&y>=0&&y<=100)
  if(night)assert.equal(art,'atlas-night')
  if(id==='range-night')assert.equal(x,landmarks.moon.x/12.6)
  if(id==='fen-night')assert.equal(y,landmarks.lavender.y/8.4)
 }
 assert.equal(oldNames.size,37)
 assert.equal(names.size,37)
 assert.equal(studioTitle('showdown',piece('showdown').title),'Worldheart')
 assert.throws(()=>releaseTitle('fen','Missing'))
 assert.throws(()=>studioTitle('boss','Incorrect'))
})
