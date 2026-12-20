import {getLearn} from '../roster.js'
import {moves} from '../rules.js'

// A Rocket crew keeps its specialty across Badge orders. Read each column
// as a partner growing up. Promotion gives it a larger supporting cast.
const crews={
 fossils:[41,23,19,109,27],bridge:[23,41,52,96,109],harbor:[52,96,19,41,72],
 raid:[19,109,96,23,52],scope:[95,111,52,115,27,104],fuji:[92,96,104,41,109],
 employees:[81,96,109,100,52],signal:[100,88,81,109,96],
 takeover:[52,29,32,111,115,104],
 ambush:[19,23,109,41,96],executive:[109,88,92,115,96,52],
 escapees:[88,126,52,111,109],intercept:[81,100,125,109,88]
}
const advanced={
 19:[20],23:[24],27:[28],29:[30,31],32:[33,34],41:[42],52:[53],72:[73],81:[82],88:[89],
 92:[93,94],96:[97],100:[101],104:[105],109:[110],111:[112]
}
export function rocketTeam(c,q){
 const n=c.badges.length,late=c.heat>=5,elite=q.rocket>1||q.speaker===19
 // Timed objectives already call reinforcements. A second reserve wave
 // made the evacuation beacon fall before a defender could take a turn.
 const timed=['guard','block','survive'].includes(q.objective)
 const size=timed?(n>=3?3:2):Math.min(6,2+Number(elite||late)+Number(n>=2)+Number(n>=5)+Number(n>=7&&q.rocket===3))
 return crews[q.key].slice(0,size).map((id,i)=>{
  const line=advanced[id]
  if(!line)return id
  const ready=n>=3||n>=1&&i===0||n>=2&&(elite||late)
  if(!ready)return id
  return line[1]&&n>=5?line[1]:line[0]
 })
}
// Both sides obey the same learnability rules. Select a gentler opening
// loadout on early routes. An owned partner retains its full learned list.
const modest=(k,tier)=>{
 const m=moves[k]
 return !m.recharge&&k!=='Hydro Pump'&&k!=='Earthquake'&&m.p<=(tier?29:24)&&m.c<=(tier?4:3)
}
const crewSkills={17:'Tailwind',18:'Tailwind',20:'Crunch',24:'Glare',42:'Confuse Ray',53:'Fake Tears',64:'Calm Mind',65:'Shadow Ball',82:'Electroweb',89:'Acid Spray',94:'Hypnosis',97:'Hypnosis',101:'Thunder Wave',110:'Sludge Bomb',115:'Helping Hand'}
const cheapHit=k=>moves[k].p>0&&moves[k].c===1&&k!=='False Swipe'
export function prepareMoves(m,q,badges){
 if(m.id===132||q.tutorial||q.edict||q.gym||q.league!=null)return
 const learned=getLearn(m)
 // A wild group has no Poké Ball bench. Keep the technique in the
 // learnset for after capture, but equip a usable move on the field.
 if(q.wild&&m.moves.some(k=>moves[k].effect==='baton')){
  m.moves=[...new Set([...m.moves,...learned])].filter(k=>moves[k].effect!=='baton'&&k!=='False Swipe').slice(0,4)
 }
 const preferred=crewSkills[m.id]
 if((q.rocket||q.rival)&&badges>=2&&learned.includes(preferred)&&!m.moves.includes(preferred)){
  const replace=[3,2,1].find(i=>m.moves.some((k,j)=>j!==i&&cheapHit(k)))
  if(replace!=null)m.moves[Math.min(m.moves.length,replace)]=preferred
 }
 if(badges>=3&&m.level>=15)return
 const pick=[...new Set([...m.moves,...learned])].filter(k=>(!q.wild||moves[k].effect!=='baton')&&modest(k,badges>0&&m.level>=10))
 const cheap=pick.find(k=>cheapHit(k))
 if(cheap&&!pick.slice(0,4).includes(cheap))pick[3]=cheap
 if(pick.length)m.moves=pick.slice(0,4)
}

// Hand-picked answers to common immunities. Use a compatible, learned
// move, never grant a universal attack or replace an ace’s signature TM.
// Slot order keeps the inexpensive finisher and distinctive utility intact.
const coverage={
 4:[1,'Scratch'],7:[3,'Icy Wind'],8:[1,'Icy Wind'],9:[1,'Ice Beam'],28:[1,'Smack Down'],
 29:[1,'Scratch'],34:[2,'Poison Tail'],38:[1,'Snarl'],55:[3,'Confusion'],60:[3,'Mud Shot'],
 66:[1,'Fire Punch'],74:[3,'Smack Down'],78:[3,'Stomp'],90:[2,'Icy Wind'],93:[1,'Acid Spray'],
 98:[1,'Night Slash'],101:[1,'Swift'],106:[2,'Rock Slide'],111:[2,'Rock Slide'],116:[2,'Icy Wind'],
 117:[2,'Icy Wind'],120:[3,'Icy Wind'],126:[2,'Thunder Punch'],128:[1,'Trailblaze'],
 133:[2,'Bite'],134:[2,'Icy Wind'],136:[1,'Bite'],143:[2,'Ice Punch']
}
const gymPlan={110:[3,'Clear Smog'],75:[3,'Sandstorm'],76:[1,'Sandstorm'],114:[2,'Leech Seed'],42:[2,'Confuse Ray'],122:[0,'Light Screen'],97:[2,'Reflect']}
const elitePlan={87:[2,'Haze'],107:[2,'Submission'],106:[3,'Brick Break'],42:[2,'Confuse Ray'],130:[1,'Crunch'],65:[1,'Reflect']}
export function trainOpponent(m,q,ace,badges){
 if(q.tutorial||q.wild||q.edict||m.id===132)return
 const tactic=q.gym?gymPlan[m.id]:q.league!=null?elitePlan[m.id]:null
 if(!tactic&&!coverage[m.id]&&!ace)return
 const learned=getLearn(m)
 const locked=new Set()
 function teach(pair,tm=false){
  if(!pair)return
  const [index,name]=pair
  if(!tm&&(!learned.includes(name)||!q.gym&&q.league==null&&badges<3&&!modest(name,badges>0&&m.level>=10)))return
  if(!m.moves.includes(name)){
   const i=[index,3,2,1,0].find(i=>i<=m.moves.length&&!locked.has(m.moves[i])&&
    (cheapHit(name)||m.moves.some((k,j)=>i!==j&&cheapHit(k))))
   if(i==null)return
   m.moves[i]=name
  }
  locked.add(name)
 }
 if(ace)teach([3,q.signature],true)
 teach(coverage[m.id])
 teach(tactic)
}

const leaders=['ridge','tide','tempo','garden','venom','warp','flare','fault']
const league=['frost','impact','ghost','sky','coverage']
export function trainerStyle(c,q){
 if(q.league!=null)return league[q.league]
 if(q.gymId!=null||q.rematch!=null)return leaders[q.gymId??q.rematch]
 if(q.rival)return c.badges.length>=4||q.rival>=4?'coverage':'tempo'
 if(q.rocket){
  if(q.speaker===11)return 'fault'
  if(q.rocket>1||c.badges.length>=3)return q.barrier||q.objective==='guard'?'siege':'venom'
 }
}

// Tie-break only legal, useful actions. Never substitute a themed move
// for a clear knockout, ignore the objective or change a damage roll.
const preferences={
 ridge:{moves:['Rock Tomb','Rock Slide','Rock Wall','Sandstorm'],high:true},
 tide:{moves:['Water Pulse','Surf','Whirlpool','Rain Dance'],water:true},
 tempo:{moves:['Thunder Wave','Electroweb','Agility','Tailwind','Quick Attack']},
 garden:{moves:['Vine Wall','Sleep Powder','Leech Seed','Solar Beam','Energy Ball']},
 venom:{moves:['Poison Sting','Sludge Bomb','Acid Spray','Toxic','Hypnosis']},
 warp:{moves:['Teleport','Psychic','Calm Mind','Psybeam']},
 flare:{moves:['Flamethrower','Fire Fang','Sunny Day','Heat Wave','Blast Burn']},
 fault:{moves:['Earthquake','Bulldoze','Dig','Helping Hand','Rock Smash']},
 siege:{moves:['Metal Sound','Thunder Wave','Acid Spray','Electroweb']},
 frost:{moves:['Ice Beam','Icy Wind','Blizzard','Ice Punch']},
 impact:{moves:['Low Sweep','Rock Smash','Seismic Toss','Submission','Brick Break']},
 ghost:{moves:['Hypnosis','Shadow Ball','Confuse Ray','Sludge Bomb']},
 sky:{moves:['Dragon Dance','Dragon Claw','Fly','Hyper Beam'],high:true},
 coverage:{moves:['Tailwind','Helping Hand','Reflect','Light Screen'],counter:true}
}
export function trainerPreference(style,m,src,t,foe,effective){
 const p=preferences[style]
 if(!p?.moves?.includes)return 0
 if(p.counter&&foe&&!foe.side&&m.p>0&&effective(m,foe)>1)return 1.25
 if(p.moves.includes(m.name))return 1
 if(p.high&&src.h>t.h||p.water&&(src.kind==='water'||t.kind==='water'))return .6
 return 0
}
