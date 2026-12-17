import {dex} from './species.js'
import {schools,choose} from './rules.js'
// Scale the six individual base stats to the campaign's damage and turn clocks.
const names={29:'Nidoran♀',32:'Nidoran♂',83:'Farfetch’d',122:'Mr. Mime'}
const cap=s=>s[0].toUpperCase()+s.slice(1)
const routes={
 fly:[6,12,15,16,17,18,21,22,41,42,49,81,82,83,123,142,144,145,146,149,151],
 burrow:[23,24,27,28,31,34,50,51,74,75,76,95,104,105,111,112],
 phase:[63,64,65,92,93,94,122,150],
 jump:[4,5,19,20,25,26,29,30,32,33,35,36,37,38,39,40,52,53,56,57,58,59,60,61,62,77,78,84,85,106,107,115,125,133,135,136],
 climb:[1,2,3,10,11,13,14,43,44,45,46,47,48,66,67,68,69,70,71,108,114,127,147,148]
}
const traits={
 Blaze:[4,5,6,37,38,58,59,77,78,126,136,146],Torrent:[7,8,9,60,61,62,116,117,130,134],Overgrow:[1,2,3,69,70,71,114],Static:[25,26,100,101,125],
 'Keen eye':[16,17,18,21,22,83,84,85,142],Shell:[11,14,28,80,90,91,98,99,131,138,139,140,141],Levitate:[81,82,109,110,137],
 Synchrony:[64,65,96,97],Runaway:[19,20,29,32,50,51,52,77],Chlorophyll:[43,44,45,102,103],'Swift swim':[54,55,72,73,86,87,118,119,120,121,129],
 Sturdy:[74,75,76,95,111,112,143],Guts:[56,57,66,67,68,106,107],Shadow:[92,93,94],Limber:[132],Adapt:[133],Mender:[35,36,113,151],
 Hustle:[46,47,53,115,123,124,127,128],Spines:[13,15,27,30,31,33,34],Conduit:[135,145],'Frost coat':[144],'Last light':[41,42,104,105],
 Regrowth:[10,12,48,49,79,108],'Sand veil':[88,89],Pressure:[150],'Inner light':[39,40,122],'Light feet':[63,147],Intimidate:[23,24,130],
 Clarity:[148],'Clear scales':[149]
}
const lookup=(table,id)=>Object.keys(table).find(k=>table[k].includes(id))
const customs={
 1:'Vine Whip/Vine Wall/Synthesis/Razor Leaf',2:'Mega Drain/Nettle net/Synthesis/Razor Leaf',3:'Elder grove/Vine Wall/Acid pool/Razor Leaf',
 4:'Ember/Fire Spin/Sunstride/Fire Fang',5:'Flame Burst/Claw/Ember/Fire Fang',6:'Flamethrower/Fly/Falling sun/Fire Fang',
 7:'Water Gun/Surf/Ripple cure/Bubble',8:'Surf/Hydro Pump/Whirlpool/Bubble',9:'Hydro Pump/Surf/Water Gun/Bubble',
 10:'String Shot/Harden/Nip/Tackle',11:'Harden/Tackle/String Shot/Fortify',12:'Sweet pollen/Gust/Wing Attack/Nip',
 15:'Venom pin/Swarm/Sting/Nectar sip',16:'Gust/Tailwind/Feather/Vault',17:'Fly/Tailwind/Gust/Feather',18:'Cyclone/Skyfall/Tailwind/Feather',
 19:'Tackle/Vault/Feint/Swipe',20:'Bite/Swift Rush/Swipe/Drive',21:'Feather/Gust/Leg sweep/Tackle',
 24:'Venom pin/Venom Jet/Bite/Sting',25:'Thunderbolt/Thunder Wave/Quick Attack/Thunder Shock',26:'Storm Bolt/Thunder/Thunderbolt/Thunder Shock',
 31:'Venom pin/Palm strike/Furrow/Rock Wall',34:'Earthquake/Acid pool/Palm strike/Rupture',
 35:'Wish/Glimmer/Chorus/Dewdrop',36:'Moonbeam/Dawn chorus/Pixie ring/Dewdrop',37:'Ember/Dread/Fade/Fire Fang',38:'Fire Spin/Sunny Day/Wish/Fire Fang',
 39:'Sing/Echo burst/Chorus/Tackle',40:'Starfall/Sing/Chorus/Tackle',41:'Venom pin/Nectar sip/Feather/Wing Attack',42:'Night chill/Poison Fang/Air lift/Feather',
 43:'Sweet pollen/Nettle net/Razor Leaf/Venom pin',45:'Elder grove/Toxic rain/Synthesis/Razor Leaf',48:'String Shot/Sweet pollen/Nip/Acid pool',
 50:'Furrow/Dig/Sinkhole/Mudball',51:'Fault line/Dig/Earthquake/Mudball',52:'Feint/Swift Rush/Swipe/Shadow Step',53:'Pursuit/Ambush/Swipe/Dread',
 54:'Mind curl/Surf/Bubble/Mind Burst',55:'Mind bend/Water Gun/Whirlpool/Bubble',56:'Leg sweep/Palm strike/Shoulder roll/Drive',58:'Ember/Sunstride/Bite/Fire Fang',59:'Flame Burst/Bite/Sky kick/Fire Fang',
 62:'Shoulder roll/Surf/Palm strike/Sky kick',63:'Teleport/Mind curl/Pulse/Transpose',64:'Mind Burst/Teleport/Pulse/Transpose',65:'Mind bend/Transpose/Teleport/Pulse',
 66:'Palm strike/Shoulder roll/Guard crush/Second wind',67:'Sky kick/Palm strike/Drive/Rupture',68:'Seismic drop/Rupture/Shoulder roll/Palm strike',
 72:'Acid pool/Whirlpool/Ferry/Sting',74:'Rock Wall/Furrow/Flint/Slate chip',76:'Earthquake/Rock Wall/Flint/Monolith',
 79:'Rest/Surf/Pulse/Mind curl',80:'Ferry/Whirlpool/Mind Burst/Pulse',81:'Magnetic Tug/Thunderbolt/Metal Claw/Rivet',82:'Magnetic Tug/Thunder/Rivet/Thunder Shock',
 83:'Wind shear/Feint/Feather/Guard crush',86:'Ferry/Frost shard/Ripple cure/Bubble',87:'Bladesleet/Surf/Ferry/Rime',88:'Acid pool/Vine Wall/Feint/Sting',
 91:'Bastion/Surf/Frost shard/Rime',92:'Fade/Lantern/Acid pool/Wisp',93:'Dread/Night chill/Possession/Wisp',94:'Shadow Step/Shadow Ball/Bite/Wisp',
 95:'Furrow/Rock Wall/Rock Throw/Flint',96:'Sing/Mind curl/Pulse/Haunt',97:'Sing/Mind bend/Afterworld/Pulse',
 99:'Water Gun/Guard crush/Harden/Claw',101:'Thunder/Echo burst/Abyss/Thunder Shock',103:'Vine Wall/Starfall/Elder grove/Razor Leaf',
 104:'Furrow/Drive/Feint/Mudball',105:'Fault line/Bonemerang/Feint/Mudball',110:'Toxic rain/Acid pool/Haunt/Sting',
 111:'Drive/Rock Wall/Furrow/Mudball',112:'Monolith/Rock Throw/Rupture/Flint',113:'Wish/Chorus/Synthesis/Dewdrop',114:'Vine Wall/Vine Whip/Nettle net/Razor Leaf',
 115:'Drive/Swift Rush/Helping Hand/Tackle',117:'Hydro Pump/Whirlpool/Dragon Stream/Bubble',121:'Starfall/Surf/Teleport/Pulse',122:'Transpose/Rock Wall/Mind bend/Pulse',
 123:'Air lift/Pinion/Chitin charge/Nip',124:'Winter hush/Sing/Snowdrift/Rime',125:'Thunderbolt/Palm strike/Storm Call/Thunder',126:'Flamethrower/Ember/Flame Burst/Fire Fang',
 127:'Shoulder roll/Guard crush/Leg sweep/Nip',128:'Drive/Comet tackle/Earthquake/Tackle',129:'Vault/Surf/Bubble/Tackle',
 130:'Hydro Pump/Dragon Stream/Ferry/Bubble',131:'Ferry/Surf/Frost shard/Rime',132:'Transform/Feint/Tackle/Transpose',133:'Swift Rush/Feint/Helping Hand/Tackle',
 134:'Ferry/Hydro Pump/Ripple cure/Bubble',135:'Thunderbolt/Thunder/Storm Bolt/Thunder Shock',136:'Sunstride/Falling sun/Sunny Day/Fire Fang',
 137:'Triplet/Transform/Teleport/Pulse',139:'Surf/Rock Wall/Monolith/Bubble',141:'Nectar sip/Hydro Pump/Guard crush/Claw',142:'Rock Slide/Fly/Gust/Flint',
 143:'Rest/Drive/Fortify/Tackle',144:'Blizzard/Hail/Gust/Rime',145:'Storm Call/Thunder/Thunderbolt/Thunder Shock',146:'Falling sun/Fly/Sunny Day/Fire Fang',
 147:'Dragon Stream/Thunder/Ferry/Claw',148:'Storm Bolt/Scale rush/Dawn chorus/Claw',149:'Astral storm/Royal roar/Fly/Claw',
 150:'Mind bend/Starfall/Transpose/Pulse',151:'Transform/Teleport/Dawn chorus/Pulse'
}
const stones={25:'Thunder Stone',30:'Moon Stone',33:'Moon Stone',35:'Moon Stone',37:'Fire Stone',39:'Moon Stone',44:'Leaf Stone',58:'Fire Stone',61:'Water Stone',70:'Leaf Stone',90:'Water Stone',102:'Leaf Stone',120:'Water Stone'}
const trade=[64,67,75,93]
const evolved=id=>dex[id-1]&&dex[id-1][4]<=151?dex[id-1][4]:0
const stages=id=>evolved(id)?1+stages(evolved(id)):0
const big=[3,6,9,59,68,76,95,103,112,115,130,131,142,143,144,145,146,149,150]
export const catalog={}
for(let [id,n,h,raw,parent,rate,v,a,d,sa,sd,s] of dex){
 const name=names[id]||cap(n)
 const types=raw.split(' ').map(cap)
 const mode=lookup(routes,id)||(types.includes('Water')?'swim':'walk')
 const passive=lookup(traits,id)||'Magic guard'
 const stage=stages(id)
 const rare=[144,145,146,150,151].includes(id)?3:rate<=45?2:rate<135?1:0
 const size=big.includes(id)?([6,95,130,149].includes(id)?1.65:1.31):Math.min(1.19,.86+h*.026)
 const evolutions=dex.filter(r=>r[4]===id).map(([next])=>{
  if(id===133)return [next,'Item',['Water Stone','Thunder Stone','Fire Stone'][next-134]]
  if(stones[id])return [next,'Item',stones[id]]
  if(trade.includes(id))return [next,'Bond',55]
  if(id===41)return [next,'Time',10]
  if(id===148)return [next,'Badge',6]
  return [next,'Level',stage?18+id%5:[10,13].includes(id)?6:9+id%4]
 })
 const [primary,secondary]=types
 const group=schools[primary],extra=schools[secondary||primary]
 const fallback=[group[0],choose(group,id+2),choose(extra,id+1),group.find(k=>['Flint','Rime','Wisp','Claw','Nip','Feather','Pulse','Tackle','Sting','Swipe','Dewdrop','Metal Claw','Palm strike','Bubble','Razor Leaf','Thunder Shock','Fire Fang','Mudball'].includes(k))||'Tackle']
 const kit=customs[id]||[...new Set([...fallback,...group,...extra])].slice(0,4).join('/')
 catalog[id]=[name,types.join(' '),mode,passive,Math.round(43+v*.42),Math.round(5+a*.158),Math.round(4+d*.142),Math.round(55+s*.66),Math.round(5+sa*.158),kit,evolutions,stage,rare,size,Math.round(4+sd*.142)]
}
export const openingTeam=[25,4,7,1],openingFoes=[19,16,133]

