// Private human-playtest kit. Reproduce four campaign encounters from genuine
// wins. This tool never writes to the hosted tree and uses no real save files.
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {playJourney} from '../tests/kanto-player.mjs'
import {difficulties} from '../src/challenges.js'
import {catalogByKey} from '../src/story.js'
import {validSave} from '../src/saves.js'
import {species} from '../src/roster.js'

const release=JSON.parse(readFileSync('package.json')).version
const folder='.work/kanto/playtests/'+release
const src='.work/kanto/packaged'
const root=join(folder,'practice')
mkdirSync(root,{recursive:true})
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
for(const f of ['assets/game.js','index.html','assets/game.css'])assert.equal(hash(f),hash(join(src,f)),'Run npm run package first')
const jsHash=hash(join(src,'assets/game.js'))
const cases=[
 ['gym2','Lt. Surge','Vermilion Gym','Can you see which partner moves next after a Speed change?'],
 ['gym6','Blaine','Cinnabar Gym','What difference did the weather make to your choice of attack?'],
 ['summit','Rival','Victory Road','How did you decide which partner to hold in reserve?'],
 ['league4','Champion','Indigo Plateau','What supplies were left? Which decision cost you the most HP?']
]
const records=[]
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const journal=join(folder,'sample.json')
if(!process.argv.includes('--reuse')){
 const out=mkdtempSync(join(folder,'earned-'))
 for(const difficulty of difficulties){
  const id=7,route='Rescue',seed=483
  const {log,c}=playJourney({id,route,path:route,difficulty,pick:69,seed,profile:'trained',archive:true,out,fieldTips:true})
  assert.equal(c.ending,route)
  console.log(difficulty,'completed',log.battles.length,'battles')
  for(const [key,title,place,question] of cases){
   const suffix=key==='league4'?'league-4':catalogByKey[key].n
   const first=read(join(out,`${id}-${difficulty}-${route}-start-${suffix}.json`))
   const last=read(join(out,`${id}-${difficulty}-${route}-win-${suffix}.json`))
   assert.ok(validSave(first)&&validSave(last))
   assert.equal(first.b.difficulty,difficulty)
   assert.ok(!first.b.end)
   assert.equal(last.b.end,'win')
   assert.equal(first.b.label,last.b.label)
   assert.equal(first.ctx.main??first.ctx.league,key==='league4'?4:suffix)
   const team=first.b.units.filter(u=>u.side===0&&!u.npc&&!u.wisp).map(v=>[species[v.id].name,v.level,v.id,!!v.luminous])
   assert.ok(team.length>=2&&team.length<=6)
   records.push({key,difficulty,title,place,question,first,team})
  }
 }
 writeFileSync(journal,JSON.stringify({jsHash,records}))
}else{
 const sheet=read(journal)
 assert.equal(sheet.jsHash,jsHash)
 records.push(...sheet.records)
}
assert.equal(records.length,12)
if(!process.argv.includes('--samples-only')){
 cpSync(join(src,'assets'),join(root,'assets'),{recursive:true})
 cpSync(join(src,'NOTICES.txt'),join(root,'NOTICES.txt'))
 const index=readFileSync(join(src,'index.html'),'utf8')
 const template=readFileSync('tools/kanto-playtest.html','utf8')
 const all=[]
 for(const {key,difficulty,title,place,question,first,team} of records){
  const slug=difficulty.toLowerCase()+'-'+key
  assert.match(slug,/^[a-z0-9-]+$/)
  const start=readFileSync('tools/kanto-rehearse.js','utf8')
  // Even if the isolated storage shim fails to install, the game must never
  // fall back to reading or writing a tester's regular profile.
  const html=index.replace(/<script src="assets\/game\.js" [^>]*><\/script>/,()=>
   '<script type="application/json" id="checkpoint">'+JSON.stringify(first).replaceAll('<','\\u003c')+'</script>\n<script>'+start+'</script>')
   .replace(/<title>[^<]+<\/title>/,`<title>Practice · ${title} · ${difficulty}</title>`)
  assert.ok(html.includes('id="checkpoint"'))
  writeFileSync(join(root,slug+'.html'),html)
  all.push({key,title,slug,difficulty,team,place,question,badges:first.c.badges.length,weather:first.b.weather})
 }
 writeFileSync(join(root,'index.html'),template.replace('/*DATA*/',()=>JSON.stringify(all).replaceAll('<','\\u003c')).replace('/*VERSION*/',release))
 console.log('Local only',join(root,'index.html'))
}
