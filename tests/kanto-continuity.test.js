import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {buildSync} from 'esbuild'
import {assertKanto,assertKantoTitle} from './kanto-text.mjs'
import {storyline,requests,guilds,cast,endings,choices,crests,catalogByKey} from '../src/story.js'
import {missionAt,leagueEncounter} from '../src/kanto/progress.js'
import {fieldLines} from '../src/kanto/field-lines.js'
import {closingLine} from '../src/kanto/plot.js'
import {viridian,champion,save,clearBattle} from './kanto-path.mjs'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {landmarks} from '../src/kanto/atlas.js'
import {gyms} from '../src/kanto/leaders.js'
import {goalTitle,goalHelp,act,where} from '../src/combat.js'
import {encounter} from '../src/campaign.js'
import {species} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {victoryDetail} from '../src/objectives.js'
import {restoreSave} from '../src/saves.js'
import {recordings} from '../src/music/recordings.js'
import {songs} from '../src/music/catalog.js'
import {field} from './combat-fixture.mjs'

const all=[...storyline,...requests],groups=['Research','Rescue','League']
const copy=d=>JSON.parse(JSON.stringify(d))
test('The executable game, menus, guides, map, NPCs and every Music Room title use Kanto',()=>{
 // Follow actual import edges, including the editor, Pokégear, Community
 // League, practice, save prompts and fallback paths, excluding test fixtures.
 const bundle=buildSync({entryPoints:['src/app.js'],write:false,bundle:true,metafile:true,legalComments:'none',charset:'utf8',minifyWhitespace:true})
 const js=bundle.outputFiles[0].text
 assert.deepEqual(Object.keys(bundle.metafile.inputs).filter(p=>p.includes('/archive/')),[])
 // Catch obsolete scores before an unused cue gets added back to the player.
 for(const name of readdirSync('src/music').filter(f=>f.endsWith('.js'))){
  const path='src/music/'+name
  assertKanto(readFileSync(path,'utf8'),path)
 }
 assertKanto(js,'runtime')
 for(const path of ['index.html','PLAY.txt','TACTICS.md','README.md','GAME_DESIGN.md','COMBAT.md','COMMUNITY_SCOPE.md'])assertKanto(readFileSync(path,'utf8'),path)
 // The iris texture is unrelated to the old character. Inspect only the exported credit.
 const generator=readFileSync('tools/export.py','utf8').match(/generator=['"]([^'"]+)['"]/)
 assert.equal(generator?.[1],'Pokémon Tactics / Blender')
 assertKanto(JSON.stringify([all,landmarks,cast,guilds,choices,endings,recordings,songs]),'content')
 for(const term of ['Pallet Town','Professor Oak','Team Rocket','Indigo Plateau','Pokégear','Community League'])assert.ok(js.includes(term),term)
 assert.deepEqual(Object.keys(guilds),groups)
 assert.deepEqual(Object.keys(endings),groups)
 assert.equal(new Set(Object.values(endings).flat()).size,6)
 assert.deepEqual(crests,['Boulder','Cascade','Thunder','Rainbow','Soul','Marsh','Volcano','Earth'])
 assert.deepEqual(gyms.map(g=>g.name),['Brock','Misty','Lt. Surge','Erika','Koga','Sabrina','Blaine','Giovanni'])
 assert.equal(cast.length,24)
 assertKanto('Lightning Rod redirects Electric moves.','abilities')
 for(const title of ['The sealed shaft','Lightning Rod','The ferrymen\'s wager','The mind below'])assert.throws(()=>assertKantoTitle(title,'legacy request'))
 assert.equal(Object.keys(landmarks).length,59)
 for(const term of ['Tamsin','Crownfall','Legends of the Wild / Blender','Trial of the tide','The sluice key','conjures a guardian','The tide gate opened'])assert.throws(()=>assertKanto(term,'legacy'))
})
test('Reopen every scene with every starter, Badge count, Mt. Moon branch and Silph choice',()=>{
 const speakers=new Set(),cities=new Set()
 assert.equal(storyline.length,44)
 assert.equal(requests.length,78)
 for(const first of [1,4,7,25]){
  const c=viridian(first)
  for(let n=0;n<=8;n++){
   c.badges=Array.from({length:n},(_,i)=>i)
   for(const group of groups){
    c.commitment=group
    c.heat=n*2
    for(const route of groups){
     c.flags[catalogByKey.fossils.n]=route
     c.lateMoon=!!(n%2)
     for(const job of all){
      const q=missionAt(c,job),lines=fieldLines(q,c),finish=closingLine(q)
      const text=[q.title,q.details,q.branch||'',q.setup||'',goalTitle(q),goalHelp(q),...lines.map(l=>l[1]),finish[1]].join(' ')
      assertKantoTitle(q.title,q.key)
      assertKanto(text,q.key)
      assert.doesNotMatch(text,/undefined|\[object |Silph Co\.\.|the gates close/i,q.key)
      for(const [id,line] of [...lines,finish]){
       assert.ok(cast[id]&&line.trim(),q.key)
       speakers.add(id)
      }
      cities.add(q.place)
      if(q.key===(c.lateMoon?'signal':'raid'))assert.match(q.branch,({Research:/entrance/,Rescue:/Clefairy/,League:/guard/})[route])
      if(q.key==='gym7'){
       assert.ok(q.branch.includes(group))
       assert.equal(landmarks.r23.gate,'badges')
       assert.match(finish[1],/eight Badges on Route 23 to reach Victory Road/)
      }
      if(q.objective==='rescue'){
       assert.match(goalHelp(q),/marked Poké Ball.*blue flag/)
       assert.ok(goalHelp(q).includes(species[q.traveler].name),q.key)
       if(['fossils','warden','pewter1','vermilion1','mentor3'].includes(q.key))assert.match(q.details,/Poké Ball/)
      }
     }
    }
   }
  }
 }
 assert.ok(cities.size>=30)
 for(let id=0;id<20;id++)assert.ok(speakers.has(id),cast[id][0])
})
test('Title defenses acknowledge the Champion, the actual opponent and the right starter line after saving',()=>{
 for(const first of [1,4,7,25]){
  const c=champion(viridian(first),{check:false})
  assert.ok(enterLeague(c))
  const firstLines=new Set()
  for(let i=0;i<5;i++){
   const q=leagueEncounter(c),ctx=leagueContext(c)
   const normal=leagueEncounter({...c,league:{n:i,rematch:false}})
   assert.notEqual(q.details,normal.details)
   assert.ok(q.details.includes(species[i===4?q.enemy.at(-1):[91,95,97,6][i]].name))
   assert.notEqual(fieldLines(q,c).at(-1)[1],q.details)
   firstLines.add(q.details)
   if(i===4){
    assert.equal(q.title,'Title defense')
    assert.match(q.closing,/held the title/)
    assert.doesNotMatch(q.closing,/You’re the Champion of Kanto/)
   }
   const b=encounter(c,ctx),state=copy(save(c,b,ctx))
   assert.equal(b.desc,q.details)
   state.b.desc=normal.details;state.b.label=normal.title
   const restored=restoreSave(state)
   assert.equal(restored.b.label,q.title)
   assert.equal(restored.b.desc,q.details)
   assert.deepEqual(restored.c,copy(c))
   assert.deepEqual(restoreSave(copy(restored)),restored)
   clearBattle(c,ctx,{check:false})
  }
  assert.equal(firstLines.size,5)
  assert.equal(c.leagueRematches,1)
 }
})
test('A custom or Tower boss never promises a capture or names the wrong Pokémon',()=>{
 for(const [id,edict,mode] of [[151,'echo','Battle Tower'],[25,'echo','Community League'],[6,'mirror','Sandbox']]){
  const {b,u,v,observer}=field({enemy:[id],objective:'boss',edict,fieldLimit:3})
  b.mode=mode
  u.moves[0]='Tackle'
  v.hp=Math.floor(v.max*.66)+1
  observer.at=1
  assert.equal(goalTitle(b),'Defeat the marked boss')
  assert.ok(act(b,moves.Tackle,where(b,v).i))
  assert.equal(v.phase,2)
  const phase=b.log.find(row=>row.startsWith('Phase 2'))
  assert.ok(phase)
  assert.doesNotMatch(phase,/\b(Mew|Mewtwo)\b/)
  const result=victoryDetail(b)
  assert.ok(result.startsWith('Defeated '+v.name))
  assert.doesNotMatch([phase,goalHelp(b),result].join(' '),/guardian|trust|respect|recruit|capture/i)
 }
})
