import {species} from '../roster.js'
import {guideFor,travelHint} from '../traversal.js'
import {trailGoal} from '../trails.js'
import {add,bagCeiling,party} from './care.js'
import {landmarks,gymPlaces} from './atlas.js'
import {worldOpen} from './travel.js'
import {pendingChoice} from './progress.js'

// An outing may earn a field note, but never pays a second prize on Run.
// Claims are separate so collections, briefcases and routes survive a reload.
export const discoveries={
 porch:{place:'pallet',title:'Back home',story:'Mom has packed something for the road. “Take these for your partners. And come tell me about your first Badge!”',item:'Potion',n:2},
 album:{place:'pallet',title:'The photo by the stairs',badges:1,story:'Mom’s put a snapshot of your first Badge beside a picture of the day you left. A little parcel is taped to the frame.',item:'Sitrus Berry',n:3},
 hedge:{place:'r1',title:'The hidden shortcut',move:'cut',story:'Cut away the tree by the fence. You find a parcel and open a shortcut to Viridian City!',route:'Viridian shortcut',item:'Great Ball',n:2},
 grass:{place:'meadow',title:'A path through the long grass',story:'A trail of shed feathers winds off the main path. Follow it to a hollow log and a stash of berries.',item:'Leppa Berry',n:2},
 bugs:{place:'forest',title:'The Bug Catchers’ club',goal:'Catch a Bug-type Pokémon on a wild expedition here.',story:'The club spotted tiny paw prints next to a patch of gnawed berries. Pin Pikachu in the Pokédex to follow them.',trail:25,item:'Net Ball',n:2},
 bark:{place:'forest',title:'A glint in the branches',move:'cut',story:'Cut the loose branch across the trail. An old climbing pouch hangs from the exposed fork.',item:'Silver Powder'},
 dance:{place:'moon',title:'Moonlit footprints',night:true,story:'Tiny silhouettes dance across a ridge of shining rock. Follow the little star-shaped tracks to find Clefairy.',trail:35,item:'Moon Stone'},
 shaft:{place:'moon',title:'The miners’ passage',move:'strength',story:'Two rockfalls block a mine tunnel. Roll each boulder onto its plate to reach an old fossil cart and open a passage to Route 5.',route:'Route 5 tunnel',item:'Hard Stone'},
 amber:{place:'moon',title:'Prints in the stone',move:'flash',story:'Flash reveals a spiral shell and the imprint of a claw. Photograph both for the team at Cinnabar Lab.',item:'Dusk Ball',n:2},
 lantern:{place:'moon',title:'By lantern light',goal:'Catch any wild Pokémon at Mt. Moon with a Dusk Ball. The cave bonus works even in daylight.',story:'A miner holds up a lantern while you mark the spot on the survey map. The crew shares two Revives from their first-aid kit.',item:'Revive',n:2},
 pool:{place:'cerulean',title:'Canal fishing contest',goal:'Catch a Water-type Pokémon here with a Net Ball. The club lends you one each trip until you claim the prize.',story:'Your catch wins a ribbon from the Cerulean Anglers. Their best fishing waters are off the club pier.',item:'Mystic Water'},
 pier:{place:'fishing',title:'Under the jetty',move:'swim',story:'Surf beneath the planks. A glimmer of blue scales leads to the quiet bend in the river where Dratini feed.',trail:147,item:'Net Ball',n:2},
 buoy:{place:'vermilion',title:'Harbor Pokémon count',goal:'Catch the Pokémon shown on the harbor clock during a wild expedition here.',story:'The ferrymaster pins your sketch to the wheelhouse wall and hands you a parcel of fast-drying supplies.',item:'Quick Ball',n:3},
 vein:{place:'rock',title:'A hidden crystal chamber',move:'flash',story:'Flash catches a seam of crystal behind a curtain of dripping rock. At the far end, a survey pack is still dry.',item:'Metronome'},
 memorial:{place:'lavender',title:'Leave a flower',story:'Set a wildflower by the stone for a lost partner. Your team gathers quietly around you.',bond:6},
 chime:{place:'tower',title:'An answered bell',goal:'Win a wild battle here against a group with a Ghost type.',story:'The bell sounds twice. Mr. Fuji says a restless spirit has found its way home and ties a charm to your bag.',item:'Spell Tag'},
 leaves:{place:'grove',title:'The hollow tree',move:'cut',story:'Trim back the brambles around the oldest tree. A green stone is tucked between its roots.',item:'Leaf Stone'},
 quick:{place:'safari',title:'The warden’s sprint',goal:'Catch any Pokémon here by the end of round 3. Two Net Balls are on loan each outing.',story:'The warden stamps your field journal. You spot a second set of tracks inside the reserve.',item:'Ultra Ball',n:3},
 quiet:{place:'reserve',title:'Without a scratch',goal:'Catch a Pokémon here while it has full HP. Use any ball except the Master Ball.',story:'A ranger saw you befriend a Pokémon without hurting it. The warden has a gift for your next journey.',item:'Leftovers'},
 channel:{place:'r19',title:'Break in the reef',move:'swim',story:'Surf along the warm current past the ice floes. You find a passage to Route 20 and a shed scale.',route:'Route 20 crossing',trail:147},
 tide:{place:'r20',title:'The low-tide pools',move:'swim',story:'Surf beyond the sandbar. A small blue shell lies under a layer of sea glass.',item:'Water Stone'},
 records:{place:'lab',title:'A fossil under glass',requires:'amber',story:'Your photographs match both fossil beds. The lab’s restoration log mentions a later project at the Pokémon Mansion. Someone has torn out the last page.',item:'Linking Cord'},
 notes:{place:'mansion',title:'The missing page',requires:'records',story:'You fit a loose page to the missing edge. The researchers tried to reconstruct a living Mew from a single sample. A hasty note marks an escape toward Cerulean Cave.',item:'Twisted Spoon'},
 relay:{place:'victory',title:'The final rope bridge',move:'flash',requires:'shaft',goal:'Have helpers for Strength and Flash in your party or PC. Win a wild battle here using at least three types. Switched-in Pokémon and both types of a partner count.',story:'A beam of light shows you the path. Your partners steady the ropes as you pull the last crate onto the bridge.',item:'Full Restore',n:3},
 echo:{place:'cave',title:'The cavern echo',goal:'Win a wild expedition here without a partner fainting.',story:'A low hum stops when your partners gather at the pool. Below the ripples you find the remnants of a research case.',item:'Expert Belt'},
 log:{place:'cave',title:'The last transmission',requires:'notes',story:'You find a recording of Mewtwo inside the case. Beneath the static, a clear voice asks if any Pokémon can choose its own path. A ribbon is wrapped around the recorder.',item:'Choice Scarf'}
}
export const found=(c,key)=>!!c.discoveries?.includes(key)
const keys=Object.keys(discoveries)
const byPlace=new Map(Object.keys(landmarks).map(id=>[id,keys.filter(k=>discoveries[k].place===id)]))
export const discoveriesAt=id=>byPlace.get(id)||[]
export const foundHere=(c,id)=>discoveriesAt(id).filter(k=>!found(c,k))
export const harborSpecies=c=>[72,98,90,116][Math.floor(c.hour/6)]
export const safariLoan=(c,p)=>p==='safari'||p==='reserve'?2:p==='cerulean'&&!found(c,'pool')?1:0
const night=c=>c.hour<6||c.hour>=18
const inWorld=c=>worldOpen(c)&&!c.league&&!c.puzzle&&!pendingChoice(c)

export function discoveryStory(c,k){
 if(k==='porch'&&c.badges.length)return 'Mom has packed something for the road. “Come tell me how you earned that first Badge in '+landmarks[gymPlaces[c.badges[0]]].name+'!”'
 if(k==='album')return 'Mom’s put a photo of your first Badge from '+landmarks[gymPlaces[c.badges[0]]].name+' beside the picture of the day you left. A parcel is taped to the frame.'
 // Players who collected the recording before finding the case keep it.
 if(k==='log'&&!found(c,'echo'))return 'Beneath the static on an old recording, Mewtwo asks if any Pokémon can choose its own path.'
 return discoveries[k].story
}
export function homeLetter(c){
 const name=c.trainer?.name||'Trainer'
 const n=c.badges.length,latest=n&&landmarks[gymPlaces[c.badges.at(-1)]].name
 const mom=c.ending?'I saved every newspaper from the League. They all got our Champion’s name right.':
  n===8?'all those miles, and your last Gym was just up the road in Viridian City. Eight Badges! I wish I could see your face.':
  n===7?'I counted them twice. Seven Badges! Tell me about your last Gym in '+latest+'. Which partner surprised you?':
  n>=4?'I put a pin on the map for '+latest+'. '+(n===4?'Halfway already!':'More than halfway now!')+' Are your partners eating well?':
  n?'I tell everyone about your first Badge in '+landmarks[gymPlaces[c.badges[0]]].name+'. Even the mail carrier knows the story by now.':
  'that little one you chose at the lab really took a shine to you. Come home any time.'
 const oak=c.caught.length===151?'Every species in Kanto! Bring that Pokédex over. This calls for a photo.':
  c.caught.length>=100?'A hundred entries or more! Have a look at the evolutionary families still missing a branch.':
  c.caught.length>=25?'With that many partners, compare two of the same species in the PC. Even their stats can be quite different.':
  'Keep an eye on the habitat pages. They show who lives nearby and when a new species might appear.'
 return {mom:name+', '+mom,oak:(c.caught.length===1?'Your very first Pokédex entry! ':'You’ve caught '+c.caught.length+' kinds of Pokémon. ')+oak}
}

export function discoveryLock(c,k){
 const d=discoveries[k]
 if(d.requires&&!found(c,d.requires)){
  const other=discoveries[d.requires]
  return 'First visit '+landmarks[other.place].name+' for “'+other.title+'”.'
 }
 if(k==='log'&&!found(c,k)&&!found(c,'echo'))return 'Find the research case in “The cavern echo” here in Cerulean Cave.'
 if(d.badges>c.badges.length)return 'Earn your first Badge.'
 if(d.move&&!guideFor(c,d.move))return travelHint(c,d.move)
 if(d.night&&!night(c))return 'Visit from 18:00 until just before 06:00.'
 if(d.goal&&!c.observations?.includes(k))return d.goal
 return ''
}
export function revisit(c){
 return keys.filter(k=>c.visited.includes(discoveries[k].place)&&!found(c,k)&&!discoveryLock(c,k))
}

export function discoveryReward(k){
 const d=discoveries[k]
 return [d.route,d.item&&((d.n||1)+' × '+d.item),d.trail&&species[d.trail].name+' trail',d.bond&&'Party friendship +'+d.bond].filter(Boolean).join(' · ')
}
export function claimDiscovery(c,k){
 if(!inWorld(c)||!discoveriesAt(c.place).includes(k)||found(c,k)||discoveryLock(c,k))return false
 if(k==='shaft'&&c.quarry?.stage!==2)return false
 const d=discoveries[k]
 if(d.item&&(c.bag[d.item]||0)+(d.n||1)>bagCeiling)return false
 if(d.bond)for(const m of party(c))m.bond=Math.min(100,m.bond+d.bond)
 if(d.item)add(c,d.item,d.n)
 if(d.trail)(c.clues??={})[d.trail]=trailGoal
 if(k==='shaft')delete c.quarry
 ;(c.discoveries??=[]).push(k)
 return true
}

// Keep the same field note in saved rewards. The map layout can change
// between earning the note and viewing its collection instructions.
export const surveyNote=k=>'Field note · '+discoveries[k].title+' · Claim in '+landmarks[discoveries[k].place].name

// Catches count on a successful expedition or a safe return. A battle
// objective (the bell, relay or cavern) always requires an actual win.
export function noteSurvey(c,b,q,r){
 const goals=discoveriesAt(q.place).filter(k=>discoveries[k].goal&&!c.observations?.includes(k))
 if(!goals.length)return
 const caught=b.units.filter(v=>b.captured.includes(v.uid))
 const deployed=b.units.filter(v=>!v.side&&!v.npc&&v.deployed)
 const type=(v,t)=>species[v.id].types.includes(t)
 const won=b.end==='win'
 const checks={
  bugs:()=>caught.some(v=>type(v,'Bug')),
  lantern:()=>caught.some(v=>v.wild&&v.caughtIn==='Dusk Ball'),
  pool:()=>caught.some(v=>v.caughtIn==='Net Ball'&&type(v,'Water')),
  buoy:()=>caught.some(v=>v.id===harborSpecies(c)),
  chime:()=>won&&b.units.some(v=>v.wild&&type(v,'Ghost')),
  quick:()=>caught.some(v=>v.caughtRound<=3),
  quiet:()=>caught.some(v=>v.caughtUnhurt&&v.caughtIn!=='Master Ball'),
  relay:()=>won&&found(c,'shaft')&&guideFor(c,'strength')&&guideFor(c,'flash')&&new Set(deployed.flatMap(v=>species[v.id].types)).size>=3,
  echo:()=>won&&!b.report?.[0].faints&&deployed.length>0&&deployed.every(v=>v.hp>0)
 }
 for(const k of goals)if(checks[k]()){
  ;(c.observations??=[]).push(k)
  r.extras.push(surveyNote(k))
 }
}

// Two rooms, one boulder per plate. Leave and resume at either room.
// Only the loaded room can move. The second plate opens both exits.
export const galleries=[
 {rows:['#####','##.O#','#B.##','##@##','#####'],origin:11,plate:8},
 {rows:['#####','#O#.#','#..B#','##@##','#####'],origin:13,plate:6}
]
export const quarryView=c=>c.quarry||{stage:0,rock:galleries[0].origin}
export function quarryMove(c,dir){
 if(c.place!=='moon'||!inWorld(c)||found(c,'shaft')||!guideFor(c,'strength'))return false
 if(dir==='reset'){delete c.quarry;return true}
 const {stage,rock}=quarryView(c),g=galleries[stage]
 const delta={up:-5,down:5,left:-1,right:1}[dir]
 if(!g||!Number.isInteger(delta))return false
 const next=rock+delta
 if(!'.OB@'.includes(g.rows.join('')[next]||'#'))return false
 c.quarry=next===g.plate?{stage:stage+1,rock:galleries[stage+1]?.origin??-1}:{stage,rock:next}
 return true
}
export function discoveriesValid(c,{list,unique,plain,num}){
 const valid=k=>Object.hasOwn(discoveries,k)&&c.visited.includes(discoveries[k].place)
 if(c.observations!==undefined&&(!list(c.observations,k=>typeof k==='string'&&valid(k)&&!!discoveries[k].goal,1,keys.length)||!unique(c.observations)))return false
 if(c.discoveries!==undefined){
  if(!list(c.discoveries,k=>typeof k==='string'&&valid(k),1,keys.length)||!unique(c.discoveries))return false
  for(const k of c.discoveries){
   const d=discoveries[k]
   if(d.move&&!c.techniques.includes(d.move)||d.requires&&!found(c,d.requires)||d.badges>c.badges.length||d.goal&&!c.observations?.includes(k))return false
  }
 }
 if((c.observations||c.discoveries)&&!worldOpen(c))return false
 if(c.quarry!==undefined){
  if(!plain(c.quarry)||!num(c.quarry.stage,0,2)||found(c,'shaft')||!c.visited.includes('moon')||!c.techniques.includes('strength'))return false
  const {stage,rock}=c.quarry
  if(stage===2)return rock===-1
  if(!num(rock,0,24)||!'.@B'.includes(galleries[stage].rows.join('')[rock]))return false
 }
 return true
}
