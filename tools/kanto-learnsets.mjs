// Regenerate the audited move lists from the shipped 2.1 catalogue, never
// from the current build. A short list is intentional for some species.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {familiarMoves,fieldTechniques} from '../src/field-moves.js'
import {dex} from '../src/species.js'
const fixture=n=>JSON.parse(readFileSync('tests/'+n+'.json'))
const {kits}=fixture('legacy-catalog'),ref=fixture('reference-moves')
const {added}=fixture('retired-moves'),profile=fixture('reference-identity')
const by=Object.fromEntries(familiarMoves.map(row=>[row[0],row]))
const allowed=(id,k)=>ref[k]?.includes(id)||fieldTechniques.includes(k)&&kits[id-1].learn.includes(k)
const cheap=k=>k!=='False Swipe'&&by[k][3]>0&&by[k][5]===1
// Missing positions in the shipped default sets, in original slot order.
// Do not give a universal dash or an automatic four-move filler.
const newSlots={
 2:'Leech Seed',6:'Fire Blast',7:'Withdraw',10:'Bug Bite',11:'Bug Bite',12:'Bug Bite',
 13:'Bug Bite',14:'Bug Bite',15:'Bug Bite',16:'Tackle',18:'Whirlwind',19:'Bite',20:'Crunch',
 21:'Detect',22:'Whirlwind',23:'Glare',24:'Glare',27:'Fault line',28:'Fault line',
 29:'Poison Tail',30:'Crunch',32:'Peck',33:'Poison Tail',34:'Brick Break',
 35:'Reflect',36:'Light Screen',37:'Confuse Ray',39:'Reflect',40:'Light Screen',
 41:'Confuse Ray',43:'Sleep Powder',44:'Leech Seed',45:'Mega Drain',
 46:'Absorb/Bug Bite',47:'Leech Life/Absorb',48:'Bug Bite',49:'U-turn',
 50:'Fault line',51:'Mud Shot',52:'Scratch',53:'U-turn',54:'Confusion',
 56:'Circle Throw',57:'Brick Break',58:'Flame Charge',59:'Roar',62:'Circle Throw',
 63:'Confusion',64:'Confusion',65:'Psybeam',66:'Brick Break',67:'Submission',68:'Seismic Toss',
 69:'Growth',73:'Aqua Ring',75:'Rock Throw',77:'Flame Charge',79:'Confusion',
 81:'Thunder Shock',82:'Volt Switch',83:'Detect',84:'Jump Kick',85:'Jump Kick',86:'Aqua Ring',
 89:'Shadow Sneak',91:'Withdraw',92:'Shadow Sneak',93:'Will-O-Wisp',94:'Shadow Sneak',
 96:'Confusion',97:'Confuse Ray',99:'Metal Claw',101:'Volt Switch',102:'Leech Seed',104:'Smack Down',
 106:'Jump Kick',107:'Brick Break',108:'Bind',109:'Toxic',110:'Toxic',112:'Brick Break',
 113:'Swift',115:'Circle Throw',119:'Aqua Ring',121:'Psybeam',122:'Confusion',
 123:'U-turn',124:'Icy Wind/Water Pulse',127:'Bug Bite',128:'Body Slam',133:'Baton Pass',
 136:'Bite',137:'Psybeam',138:'Withdraw',140:'Scratch',141:'Brick Break',
 142:'Crunch',143:'Protect',144:'Icy Wind',146:'Fire Blast',147:'Dragon Tail',148:'Dragon Tail',
 149:'Dragon Rush',150:'Swift'
}
// Each row offers the move only to the listed species when PokéAPI
// independently confirms a direct or inherited original-form record.
// Keep a one-EP finishing attack without flattening the type matchups.
// Replaced attacks stay in the free Reminder when eligible.
const openings={
 24:[1,'Poison Tail'],36:[2,'Disarming Voice'],49:[2,'Gust'],93:[2,'Shadow Sneak'],
 107:[0,'Low Sweep'],110:[2,'Shock Wave'],117:[1,'Icy Wind'],124:[2,'Confusion'],130:[2,'Bind'],
 138:[1,'Water Gun'],142:[2,'Dragon Claw'],147:[1,'Bind'],148:[3,'Bind']
}
const lessons=[
 // Keep the three starters’ laboratory Tackle after the duel.
 [1,'Tackle',1,4,7],
 [8,'Sandstorm',27,28,50,51,74,75,76,95,104,105,111,112,138,139,140,141,142],
 [8,'Leech Seed'],[14,'Toxic',15,23,24,29,30,31,32,33,34,41,42,43,44,45,48,49,69,70,71,72,73,88,89,92,93,94,109,110,151],
 [10,'Seismic Toss',4,5,6,35,36,39,40,56,57,62,66,67,68,106,107,113,115,127,143,150,151],
 [9,'Submission',56,57,62,66,67,68,106,107,115,127],[11,'Brick Break',4,5,6,7,8,9,25,26,27,28,31,34,56,57,62,66,67,68,83,98,99,104,105,106,107,112,115,123,125,126,127,140,141,143,151],
 [9,'Confuse Ray'],[11,'Reflect',25,26,35,36,39,40,63,64,65,79,80,96,97,102,103,113,120,121,122,124,133,134,135,136,144,150,151],
 [12,'Light Screen',25,26,35,36,39,40,63,64,65,79,80,81,82,96,97,100,101,102,103,113,120,121,122,124,125,133,135,137,145,150,151],
 [11,'Crunch'],[6,'Glare'],[14,'Protect',1,2,3,7,8,9,23,24,27,28,35,36,46,47,60,61,62,72,73,74,75,76,79,80,90,91,95,98,99,108,111,112,113,115,131,138,139,140,141,143,148,149,151],
 [13,'Detect',16,17,18,21,22,25,26,41,42,52,53,56,57,66,67,68,83,104,105,106,107,123,125,127,142,150],
 [18,'Substitute',19,20,25,26,35,36,37,38,39,40,50,51,52,53,63,64,65,81,82,88,89,92,93,94,96,97,100,101,109,110,122,124,133,134,135,136,137,143,150,151],
 [11,'Roar'],[12,'Whirlwind'],[9,'Will-O-Wisp'],[6,'Confusion'],[2,'Scratch'],[5,'Withdraw'],[8,'Bug Bite'],[13,'U-turn'],[12,'Volt Switch'],[16,'Baton Pass'],
 [10,'Jump Kick'],[19,'Dragon Rush'],[24,'Fire Blast',4,5,6,37,38,58,59,77,78,126,136,146,149,151],
 [24,'Future Sight'],[15,'Grass Knot',1,2,3,25,26,43,44,45,63,64,65,69,70,71,102,103,114,122,151],
 [10,'Sand Tomb'],[11,'Circle Throw'],[20,'Sludge Wave'],[8,'Infestation'],[5,'Shadow Sneak'],
 [9,'Aqua Ring'],[10,'Ingrain'],[10,'Shock Wave',25,26,35,36,39,40,52,53,63,64,65,81,82,100,101,109,110,113,120,121,125,135,137,145,150,151],
 [9,'Smack Down',27,28,31,34,50,51,66,67,68,74,75,76,95,104,105,111,112,127,138,139,140,141,142],
 [13,'Dragon Tail'],[7,'Bind',23,24,69,70,71,72,73,88,89,95,108,114,127,130,147,148,149],
 [16,'Power Whip'],[12,'Leech Life'],[6,'Poison Tail']
]

// Guaranteed support for the tutorial, first Gym choices, Tower teams and
// signature moments. All other lessons get distinct places on the journey.
// Each starter has four equipped moves and one spare at level five.
const milestones={
 1:{6:'Sleep Powder',9:'Seed Bomb',10:'Rock Smash',12:'Sludge Bomb',15:'Growth',18:'Energy Ball',21:'Grass Knot',24:'Solar Beam'},
 4:{6:'Iron Tail',7:'Flame Burst',9:'Dragon Claw',12:'Sunny Day',15:'Flamethrower',18:'Dragon Dance',21:'Heat Wave',24:'Fire Blast'},
 7:{6:'Rain Dance',7:'Mud Shot',9:'Ice Beam',12:'Life Dew',15:'Aura Sphere',18:'Hydro Pump',24:'Skull Bash'},
 25:{5:'Iron Tail',6:'Trailblaze',9:'Play Rough',12:'Agility',15:'Nasty Plot',18:'Electroweb',21:'Thunder',24:'Volt Switch'},
 6:{22:'Slash',39:'Blast Burn'},8:{6:'Icy Wind'},9:{9:'Ice Beam'},16:{3:'Fly',6:'Wing Attack'},
 // Wild Sandshrew, Diglett and Ponyta (and Brock's coach) need
 // alternatives to high-power or expensive attacks before badge one.
 27:{3:'Scratch',19:'Earthquake'},28:{9:'Smack Down'},34:{9:'Poison Tail'},38:{6:'Sunny Day'},
 50:{2:'Scratch',3:'Slash'},54:{3:'Water Gun',5:'Rain Dance'},55:{9:'Confusion'},77:{3:'Low Kick'},
 82:{6:'Metal Sound'},90:{6:'Icy Wind'},101:{6:'Swift'},111:{9:'Smack Down'},116:{6:'Icy Wind'},
 125:{9:'Thunder Wave'},126:{3:'Low Sweep',9:'Thunder Punch'},140:{3:'Water Gun'},
 // Seadra can answer Water Absorb with Icy Wind, then learn Whirlpool.
 117:{6:'Whirlpool'},
 // Eevee has no reserve for Baton Pass on a wild outing.
 133:{2:'Bite'},134:{15:'Hydro Pump'},135:{9:'Shadow Ball'},143:{9:'Ice Punch'},145:{6:'Thunder Shock',9:'Thunder Wave'},
 // Keep Mew’s existing unlocks on every level from three onward.
 151:{3:'Metal Sound',4:'Pounce'}
}
const signatures={
 Flamethrower:15,'Hydro Pump':18,Thunder:21,Psychic:18,'Fire Blast':24,'Future Sight':24,
 'Solar Beam':24,'Skull Bash':24,'Sky Attack':24,Earthquake:24,Blizzard:24,
 'Hyper Beam':33,'Giga Impact':36,'Blast Burn':39
}
function pacedLessons(id,start,offered){
 const pending=new Map([...offered].filter(([k])=>!start.includes(k)).sort((a,b)=>a[1]-b[1]))
 const taught=new Map()
 const place=(k,level)=>{
  assert.ok(pending.has(k)&&!taught.has(level),id+' · '+k+' at '+level)
  taught.set(level,k)
  pending.delete(k)
 }
 if(pending.has('False Swipe'))place('False Swipe',5)
 for(const [l,k] of Object.entries(milestones[id]||{}))place(k,+l)

 // Avoid stranding a species with only same-type attacks before the
 // first Badge. Preserve early, low-cost answers to common immunities.
 const types=dex[id-1][3].split(' ')
 const coverage=k=>by[k][3]>0&&by[k][1]!=='Normal'&&!types.includes(by[k][1].toLowerCase())
 if(![...start,...[...taught].filter(([l])=>l<=10).map(([,k])=>k)].some(coverage)){
  const option=[...pending.keys()].find(k=>coverage(k)&&!signatures[k])
  if(option)place(option,[6,9,8,10,7].find(l=>!taught.has(l)))
 }
 // Keep a stronger move out of the opening pool even when the original
 // release offered it early. A conflicting signature takes the next beat.
 for(const [k,min] of Object.entries(signatures)){
  if(!pending.has(k))continue
  let level=min
  while(taught.has(level))level+=3
  place(k,level)
 }
 // Most partners can learn a technique every third level. For larger
 // pools, interpolate across the whole cap instead of front-loading them.
 const total=pending.size+[...taught.keys()].filter(l=>l>=6).length
 const step=Math.min(3,49/Math.max(1,total-1))
 const slots=Array.from({length:total},(_,i)=>Math.round(6+step*i))
 for(const level of taught.keys()){
  if(level<6)continue
  const index=slots.reduce((best,n,i)=>Math.abs(n-level)<Math.abs(slots[best]-level)?i:best,0)
  slots.splice(index,1)
 }
 for(const k of [...pending.keys()])place(k,slots.shift())
 return [...taught].sort((a,b)=>a[0]-b[0]).map(([l,k])=>[k,l])
}
const levels={},sets={},names=new Set()
const active=Object.keys(by)
let issues=0
for(const [n,kit] of kits.entries()){
 const id=n+1,offered=new Map()
 const warn=msg=>{console.log(id,dex[n][1],msg);issues++}
 const assign=(k,l)=>{
  if(!allowed(id,k)){warn('incompatible '+k);return}
  offered.set(k,Math.min(offered.get(k)??l,l))
 }
 const substitutions=(newSlots[id]||'').split('/').filter(Boolean)
 const replace=k=>by[k]?k:substitutions.shift()
 const start=kit.learn.slice(0,4).map(replace).filter(Boolean)
 if(substitutions.length)warn('unused '+substitutions.join('/'))
 if(openings[id])start[openings[id][0]]=openings[id][1]
 // These five defaults used to leave entire mirrors immune. Keep a
 // recognizable low-cost attack with a different damage type as well.
 if(id===38)start[1]='Snarl'
 if(id===78)start[3]='Stomp'
 if(id===93)start[1]='Acid Spray'
 if(id===134)start[1]='Icy Wind'
 if(id===27)start[start.indexOf('Earthquake')]='Sand Tomb'
 if([1,4,7].includes(id))start[3]='Tackle'
 for(const [i,k] of kit.learn.entries()){
  if(by[k])assign(k,id===27&&k==='Earthquake'?19:kit.levels[i])
 }
 for(const [l,k,...students] of lessons){
  if((!students.length||students.includes(id))&&allowed(id,k))assign(k,l)
 }
 for(const k of start)assign(k,1)
 if(start.length!==new Set(start).size)warn('duplicate '+start)
 if(id!==132&&!start.some(cheap))warn('needs low-cost attack '+start+' / '+[...offered.keys()].filter(cheap))
 if(id!==132&&!start.some(k=>dex[n][3].toLowerCase().split(' ').includes(by[k][1].toLowerCase())&&by[k][3]>0))console.log('coverage',id,start.join('/'))
 const tail=pacedLessons(id,start,offered)
 // Never move an existing unlock out of somebody's saved loadout.
 // Mew already learns a move at every level from 3 through 55.
 for(const [k,at] of [['Haze',id===151?2:11],['Clear Smog',16]]){
  if(!allowed(id,k))continue
  let level=at
  while(tail.some(([,l])=>l===level))level++
  assert.ok(level<=55)
  tail.push([k,level])
 }
 tail.sort((a,b)=>a[1]-b[1])
 const learn=start.concat(tail.map(x=>x[0]))
 learn.forEach(k=>names.add(k))
 sets[id]=learn.join('/')
 levels[id]=[...start.map(()=>1),...tail.map(x=>x[1])]
}
assert.equal(issues,0)
assert.deepEqual(active.filter(k=>!names.has(k)),[])
assert.deepEqual(added.filter(k=>!names.has(k)),[])
const save=(f,s)=>process.argv.includes('--write')?writeFileSync(f,s):assert.equal(readFileSync(f,'utf8').replaceAll('\r\n','\n'),s,f)
const object=v=>'{\n'+Object.entries(v).map(([k,a])=>' '+k+':'+JSON.stringify(a).replaceAll('"',"'")).join(',\n')+'\n}'
save('src/level-moves.js',`// Generated by tools/kanto-learnsets.mjs. Slots and unlock levels align by index.
// A species with a narrow movepool may start with fewer than four moves.
export const levelMoves=${object(sets)}
export const unlockLevels=${object(levels)}
`)
save('src/evolution-paths.js',`// Original forms, with the in-game Linking Cord for the four trades.
export const evolutionPaths=${object(profile.evolutions)}
`)
console.log('Learnsets verified for',kits.length,'partners and',names.size,'moves.')
