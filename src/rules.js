import {statText,statGroups,statWords,turnsText,changes,conditionName} from './battle-stats.js'
import {berries} from './berries.js'
import {ballStock} from './balls.js'
export {balls} from './balls.js'
// Pure definitions used by the simulator, editor and inspection UI.
import {familiarMoves} from './field-moves.js'
export const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
export const choose=(a,n)=>a[((n%a.length)+a.length)%a.length]
export function rng(seed){
 let s=seed|0
 return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}
export const types='Normal Fire Water Electric Grass Ice Fighting Poison Ground Flying Psychic Bug Rock Ghost Dragon Dark Steel Fairy'.split(' ')
export const colors=['#bda584','#ff6941','#389fff','#ffcd39','#65c942','#5edbdb','#f36951','#cc69ea','#e39d51','#9db0ff','#ff6a99','#adc440','#c9a657','#9875de','#8171ff','#928094','#8aafc4','#ff8cd3']
export const color=t=>colors[types.indexOf(t)]||'#e9c98e'
export const iconNames='CircleStar Flame Droplets Zap Leaf Snowflake BicepsFlexed FlaskConical Mountain Wind Orbit Bug Gem Ghost Crown Moon Shield Heart'.split(' ')
// Attack -> [super effective, resisted, immune]. Dual affinities multiply.
const chart={
 Normal:['','Rock Steel','Ghost'],
 Fire:['Grass Ice Bug Steel','Fire Water Rock Dragon'],
 Water:['Fire Ground Rock','Water Grass Dragon'],
 Electric:['Water Flying','Electric Grass Dragon','Ground'],
 Grass:['Water Ground Rock','Fire Grass Poison Flying Bug Dragon Steel'],
 Ice:['Grass Ground Flying Dragon','Fire Water Ice Steel'],
 Fighting:['Normal Ice Rock Dark Steel','Poison Flying Psychic Bug Fairy','Ghost'],
 Poison:['Grass Fairy','Poison Ground Rock Ghost','Steel'],
 Ground:['Fire Electric Poison Rock Steel','Grass Bug','Flying'],
 Flying:['Grass Fighting Bug','Electric Rock Steel'],
 Psychic:['Fighting Poison','Psychic Steel','Dark'],
 Bug:['Grass Psychic Dark','Fire Fighting Poison Flying Ghost Steel Fairy'],
 Rock:['Fire Ice Flying Bug','Fighting Ground Steel'],
 Ghost:['Psychic Ghost','Dark','Normal'],
 Dragon:['Dragon','Steel','Fairy'],
 Dark:['Psychic Ghost','Fighting Dark Fairy'],
 Steel:['Ice Rock Fairy','Fire Water Electric Steel'],
 Fairy:['Fighting Dragon Dark','Fire Poison Steel']
}
export function affinity(type,def){
 const [weak,resist,immune='']=chart[type]||['','']
 return def.reduce((m,t)=>m*(immune.includes(t)?0:weak.includes(t)?2:resist.includes(t)?.5:1),1)
}
export const skies=['Clear','Rain','Sun','Snow','Sandstorm','Thunder']
export const weatherRules={
 Clear:'Calm skies. No weather modifiers.',
 Rain:'Water +25%, Fire −30%. Douses flames. Slick earth slows walkers.',
 Sun:'Fire +25%, Water −30%. Fire spreads. Floods recede quickly.',
 Snow:'Ice +25%. Reach is limited to 4. Water freezes. Heavy snow slows walkers.',
 Sandstorm:'Rock and Ground +20%. Reach is limited to 3. Exposed units take chip damage.',
 Thunder:'Electric +30%. Lightning strikes the marked square and connected water each cycle.'
}
export const terrainRules={
 grass:'Meadow grass catches fire. Vines take root here.',
 road:'Stable footing. Flames burn out quickly.',
 water:'Costs extra steps. Conducts electricity. Ice creates a crossing.',
 ice:'Frozen crossing. Fire melts ice back into water.',
 bridge:'A stone crossing above the river.',
 wood:'A wooden crossing. Repeated fire can burn it away.',
 sand:'Loose earth. Can be flooded or dug out.',
 snow:'Deep powder slows grounded units.',
 marsh:'Costs extra steps. Can be drained or frozen.',
 lava:'Scorches grounded creatures without a Fire affinity.',
 stone:'High ground adds damage and extends ranged attacks.',
 void:'Open air. No unit can stop on this space.'
}
// Only for importing previously learned techniques from older saves.
export const oldSignatures={Vanguard:'Drive',Guardian:'Fortify',Striker:'Swift Rush',Assassin:'Ambush',Artillery:'Starfall',Elementalist:'Triplet',Healer:'Synthesis',Scout:'Tailwind',Controller:'Vine Wall',Summoner:'Call wisp',Disruptor:'Rupture',Support:'Chorus'}
export const typeItems={Charcoal:'Fire','Mystic Water':'Water','Miracle Seed':'Grass',Magnet:'Electric','Sharp Beak':'Flying','Soft Sand':'Ground','Twisted Spoon':'Psychic','Dragon Fang':'Dragon','Black Belt':'Fighting','Hard Stone':'Rock','Metal Coat':'Steel','Spell Tag':'Ghost','Silver Powder':'Bug','Poison Barb':'Poison','Never-Melt Ice':'Ice','Silk Scarf':'Normal','Black Glasses':'Dark','Fairy Feather':'Fairy'}
export const gear={
 ...berries,
 'Amber bell':['+12 max HP',65],'Sailcloth':['Move 1 extra tile per turn.',90],'Star prism':['+2 max energy',70],
 'Iron band':['+3 Defense against physical moves',75],'Fang bead':['+4 Attack for physical moves',80],
 'Wise glasses':['+4 Sp. Atk for special moves',80],'Silk vest':['+3 Sp. Def against special moves',75],'Wild whistle':['+12% capture chance',100],
 'Dawn ribbon':['+10 speed',95],'Rain charm':['Heal on wet ground',100],
 'Leftovers':['Restore 1/16 of max HP at the start of each turn.',130],
 'Shell Bell':['Restore 1 HP per 8 damage dealt to foes, rounded up.',120],
 'Expert Belt':['Boost super effective damage by 15%.',140],
 ...Object.fromEntries(Object.entries(typeItems).map(([k,t])=>[k,[t+' moves deal 15% more damage.',95]])),...Object.fromEntries(['Thunder','Fire','Water','Leaf','Moon'].map(s=>[s+' Stone',['Evolve a compatible Pokémon from the Bag or Gear & evolution.',110]]))
}
// Field descriptions include Tower loans. The campaign shop, equipment
// controls, sandbox and Bag continue to use the regular item catalogue.
export const fieldGear={...gear,'Focus Sash':['At full HP, survive a knockout hit from a move with 1 HP. Single use.']}
export const items={
 Potion:['Heal an ally for 32 HP.',20], 'Full Restore':['Restore all HP and cleanse ailments.',55],
 Revive:['Return a fallen ally at half HP.',70], Ether:['Recover 5 energy. Cleanse ailments.',20],
 ...ballStock,
 ...gear
}
export const natures=['Bold','Curious','Gentle','Spirited','Patient','Wild','Modest','Calm']
export const natureText=['+3 Defense','+6 Speed','+8 HP','+3 Attack','+2 EP','+1 climb','+3 Sp. Atk','+3 Sp. Def']
export const statusText={
 burn:'Loses 7% of max HP at the start of each turn, rounded up.',poison:'Loses 1/8 of max HP each turn.',
 snare:'Move one tile you could normally reach, even in snow. Speed and attack range stay the same.',...statText,
 alert:'Blocks new sleep and stun until this Pokémon takes its next action.',
 recharge:'Misses the next turn after a powerful attack. Switching and healing cannot remove it.',
 stun:'Loses the next turn and interrupts a charge. Grants Alert after the missed turn.',power:'Damage dealt +25%.',shell:'Damage taken −35%.',
 veil:'Cannot be targeted from more than two spaces away.',sleep:'Misses turns until sleep ends or damage wakes it. A missed turn grants Alert.',
 marked:'Takes 20% extra damage.',regen:'Restores 9 HP at the start of each turn.',guard:'Incoming damage is halved until the next turn.'
}
export const effectText={
 push:'Shove away',pull:'Draw closer',throw:'Throw behind user',dash:'Leap into melee',swap:'Exchange positions',
 warp:'Teleport to an empty tile',ferry:'Take a nearby ally over water',drain:'Recover half damage dealt',
 cleanse:'Clear ailments',interrupt:'Break charge',copy:'Become an ally or foe until recalled',energy:'Restore energy',
 struggle:'No form available · Take ¼ of max HP in recoil',
 summon:'Summon a wisp',wall:'Raise stone cover',vines:'Grow a vine barrier',pit:'Dig a trench',
 break:'Shatter cover',chain:'Arc to nearby enemies',splash:'Flood nearby low ground',ignite:'Light ground on fire',
 cloud:'Leave a toxic cloud',mist:'Hide allies',weather:'Change weather',sacrifice:'Costs 15% HP',shift:'Move an ally beside you',
 ...Object.fromEntries(Object.keys(statusText).map(s=>[s,s[0].toUpperCase()+s.slice(1)]))
}
// Compact move notation: power / range / energy / effect / shape / delay. Positive damage, negative healing.
// Category belongs to a move, independently of its elemental type.
const physical=new Set([
 'Dig','Tackle','Vault','Feint','Riptail','Comet tackle','Drive','Swift Rush','Sunstride','Fire Fang',
 'Seaquake','Quick Attack','Magnetic Tug','Vine Whip','Razor Leaf','Nettle net','Bramble cage',
 'Frost shard','Bladesleet','Calving','Palm strike','Shoulder roll','Leg sweep','Sky kick','Guard crush','Rupture','Seismic drop',
 'Venom pin','Poison Fang','Sting','Furrow','Bonemerang','Sinkhole','Sand rush','Fault line','Earthquake',
 'Fly','Feather','Pinion','Skyfall','Nip','Web trap','Wing Attack','Chitin charge','Slate chip','Flint',
 'Rock Tomb','Rock Throw','Crystal spike','Rock Slide','Monolith','Possession','Scale rush','Claw','Rend',
 'Sun fang','Bite','Swipe','Ambush','Pursuit','Rivet','Metal Claw','Shrapnel','Anchor','Iron star','Meteor'
])
export const moves={}
export const schools={}
function targetOf(p,effect){
 if(!p&&statGroups[effect]&&effect!=='slow')return changes[statGroups[effect][0]].up?'ally':'enemy'
 if(p<0||['haste','power','shell','veil','regen','energy','cleanse','shift','mist'].includes(effect))return 'ally'
 if(['summon','wall','vines','warp','ferry'].includes(effect))return 'empty'
 if(effect==='copy')return 'pokemon'
 return ['swap','throw','dash'].includes(effect)?'enemy':'tile'
}
function school(type,source){
 schools[type]=[]
 for(const line of source.trim().split('\n')){
  let [name,params]=line.split('|')
  let [p,r,c,fx='',shape='single',delay=0]=params.split(' ')
  let [effect,arg='1']=fx.split(':')
  if(effect==='-')effect=''
  const target=targetOf(+p,effect)
  const category=+p<=0?'Status':physical.has(name)?'Physical':'Special'
  moves[name]={name,type,category,p:+p,r:+r,c:Math.max(1,+c),effect,arg:isNaN(+arg)?arg:+arg,shape,delay:+delay,target}
  schools[type].push(name)
 }
}
school('Normal',`
Tackle|14 1 0 push
Vault|17 2 1 dash
Helping Hand|0 2 2 power:2 cross
Transform|0 4 2 copy
Rest|-26 0 2 cleanse
Feint|13 2 1 interrupt
Echo burst|20 3 3 push cross
Riptail|18 0 1 slow:2 ring
Comet tackle|34 4 4 dash single
Drive|24 1 2 push:2
Swift Rush|22 3 2 dash
Fortify|0 1 2 shell:2 cross
`)
school('Fire',`
Ember|17 4 1 burn:2
Fire Spin|16 2 2 ignite cross
Sunstride|21 3 2 dash
Flame Burst|21 3 3 push line
Hearthsong|-16 2 2 power:2
Sunny Day|0 0 2 weather:Sun
Flamethrower|25 3 3 burn:3 cone
Falling sun|33 4 4 ignite burst
Fire Fang|13 3 0
`)
school('Water',`
Water Gun|16 4 1 push
Surf|9 4 2 splash cross
Ferry|0 5 2 ferry
Ripple cure|-20 3 2 cleanse
Rain Dance|0 0 2 weather:Rain
Whirlpool|19 4 2 pull:2
Hydro Pump|24 5 3 push:2 line
Bubble|13 3 0
Seaquake|33 4 4 slow:2 cross
`)
school('Electric',`
Thunderbolt|15 4 1 chain
Thunder Shock|12 3 0
Thunder Wave|0 3 2 stun:1
Static Boost|0 3 1 haste:2
Storm Call|0 0 2 weather:Thunder
Quick Attack|14 4 1 dash
Storm Bolt|28 5 3 stun single
Thunder|30 4 4 chain cross
Magnetic Tug|15 4 1 pull
`)
school('Grass',`
Vine Whip|15 3 1 pull
Vine Wall|0 3 2 vines
Synthesis|-20 3 2 regen:2 cross
Razor Leaf|12 3 0
Nettle net|12 4 2 snare:2 cross
Sweet pollen|0 3 2 sleep
Bramble cage|22 3 3 snare:2 cross
Mega Drain|22 3 2 drain
Elder grove|29 4 4 drain burst
`)
school('Ice',`
Frost shard|16 4 1 slow:2
Snowdrift|9 3 2 snare:2 cross
Rime|12 3 0
Ice rampart|0 3 2 wall
Hail|0 0 2 weather:Snow
Bladesleet|18 4 2 interrupt line
Calving|24 3 3 push:2 cone
Winter hush|20 4 3 sleep single
Blizzard|31 4 4 slow:3 burst
`)
school('Fighting',`
Palm strike|17 1 0 break
Shoulder roll|21 1 1 throw
Leg sweep|14 0 2 snare:2 ring
Second wind|-24 0 1 power:2
Sky kick|23 3 2 dash
Guard crush|26 1 2 interrupt
Shockwave|20 3 3 push:2 line
Rupture|25 2 3 break cross
Seismic drop|42 1 4 throw single
`)
school('Poison',`
Venom pin|12 4 1 poison:2
Poison Fang|18 2 1 poison:2
Acid pool|9 3 2 cloud cross
Sting|14 2 0
Venom Jet|15 3 1
Antidote|-17 3 1 cleanse
Toxic rain|16 5 3 poison:3 cross
Caustic mist|21 3 3 break cone
Fever|23 3 2 drain
Black bloom|28 4 4 cloud burst
`)
school('Ground',`
Furrow|15 3 1 pit
Bonemerang|19 4 2 interrupt line
Mudball|12 3 0
Sinkhole|14 3 2 snare:2 cross
Dig|14 4 2 warp cross
Dust devil|18 3 2 pull cross
Dune wind|0 0 2 weather:Sandstorm
Sand rush|23 4 3 dash
Fault line|27 5 3 pit line
Earthquake|35 2 4 break burst
`)
school('Flying',`
Gust|16 4 1 push:2
Tailwind|0 2 2 haste:2 cross
Fly|21 4 2 dash
Feather|12 3 0
Air lift|0 4 2 shift
Wind shear|22 4 2 interrupt line
Pinion|22 3 2 snare:2
Cyclone|24 4 3 pull:2 cross
Skyfall|33 5 4 push burst
`)
school('Psychic',`
Mind curl|16 4 1 pull:2
Transpose|0 5 2 swap
Teleport|0 5 2 warp
Pulse|12 3 0
Vigil|0 3 2 shell:3
Mind Burst|12 4 2 - cross
Sing|0 4 2 sleep
Mind bend|24 5 3 stun single
Starfall|33 6 4 push cross 50
`)
school('Bug',`
String Shot|0 4 1 slow:2
Harden|0 0 1 defenseUp:2
Nip|14 2 0
Colony|0 2 3 summon
Nectar sip|19 2 1 drain
Web trap|12 4 2 snare:2 cross
Wing Attack|22 3 2 push cone
Chitin charge|27 3 3 dash
Swarm|31 4 4 poison:2 burst
`)
school('Rock',`
Slate chip|16 4 1 interrupt
Rock Wall|0 4 2 wall
Flint|13 3 0
Rock Tomb|15 3 2 slow:2 cone
Rock Throw|22 4 2 push line
Grit|0 2 2 shell:2 cross
Crystal spike|26 4 3 marked:2
Rock Slide|28 5 3 snare:2 cross
Monolith|38 4 4 break cross
`)
school('Ghost',`
Lantern|15 4 1 drain
Fade|0 0 1 veil:2
Wisp|12 3 0
Haunt|13 4 2 marked:3
Call wisp|0 3 3 summon
Night chill|21 3 2 slow:2
Shadow Ball|19 4 3 - cross
Possession|20 4 3 swap
Afterworld|31 4 4 drain burst
`)
school('Dragon',`
Dragon Stream|16 3 1 - line
Scale rush|20 3 2 dash
Claw|16 1 0
Rend|20 2 2 break
Wyrm song|0 3 2 power:3
Sun fang|24 3 2 burn:2
Triplet|24 4 3 chain
Royal roar|24 3 3 push:2 cone
Astral storm|36 5 5 marked:2 burst 55
`)
school('Dark',`
Bite|17 2 1 drain
Shadow Step|0 4 1 warp
Swipe|14 2 0
Ambush|25 3 2 dash
Dread|14 4 2 marked:2 cross
Midnight|0 1 3 mist cross
Pursuit|24 4 2 pull
Eclipse|25 3 3 - cone
Abyss|38 4 4 sacrifice burst
`)
school('Steel',`
Rivet|17 4 1
Bastion|0 2 2 shell:3
Temper|0 2 1 power:2
Metal Claw|15 1 0
Shrapnel|17 3 2 marked:2 cone
Anchor|20 4 2 pull:3
Forge|0 3 2 wall
Iron star|27 4 3 push:2 line
Meteor|40 5 4 break cross 55
`)
school('Fairy',`
Glimmer|15 4 1 marked:2
Wish|-25 4 2 cleanse
Charm|0 3 2 attackDown:3
Dewdrop|12 3 0
Chorus|-12 2 2 energy:2 cross
Pixie ring|-15 2 3 veil:2 cross
Moonbeam|22 5 2 drain
Stardust|21 4 3 - cross
Dawn chorus|-36 4 4 regen:3 burst
`)
// Keep older level-up tables and save ordering stable. The type of the
// attack can differ from the group of species that can learn it.
for(const [name,type] of Object.entries({'Quick Attack':'Normal',Rest:'Psychic',Sing:'Normal',Harden:'Normal','Wing Attack':'Flying',Wish:'Normal'}))moves[name].type=type
for(const [name,type,category,p,r,c,effect='',arg=1,shape='single',delay=0,afterHit] of familiarMoves){
 moves[name]={name,type,category,p,r,c,effect,arg,shape,delay,target:targetOf(p,effect),...(afterHit?{afterHit}:{})}
}
// Keep instantaneous, queued and recovery moves mutually exclusive. The
// recovery is paid by the user once, never by individual targets.
for(const name of ['Hyper Beam','Giga Impact','Blast Burn'])moves[name].recharge=true
export const moveTiming=m=>m.delay?'Charge':m.recharge?'Recharge':'Instant'
// Emergency action for a field with no Pokémon to copy, e.g. a Ditto mirror.
// Deliberately outside the learnable catalogue and the four equipped slots.
export const struggle={...moves.Tackle,name:'Struggle',effect:'struggle',target:'enemy',p:22,c:0}
export const timingLabel=m=>m.delay?'Charge · '+m.delay+' ticks':m.recharge?'Recharge · skip next turn':'Instant'
// Resolve sunlight at the start of a move. A beam already in the queue
// keeps its recorded impact time if the weather changes afterwards.
const solar=moves['Solar Beam'],sunlitBeam={...solar,delay:0}
export function moveInWeather(m,weather){
 return m?.name==='Solar Beam'?(weather==='Sun'?sunlitBeam:solar):m
}
// A coverage attack can exploit a weakness the user's types do not cover.
// Normal attacks remain visible under Physical and Special.
export const coverageMove=(s,m)=>m.p>0&&m.type!=='Normal'&&!s.types.includes(m.type)
export const altersStats=m=>!!(statGroups[m.effect]||m.afterHit)
export function moveInfo(m){
 const lines=m.category?[m.category]:[]
 if(m.p)lines.push(m.p>0?m.p+' power':-m.p+' healing')
 if(m.name==='False Swipe')lines.push('Leaves at least 1 HP')
 if(m.name==='Flail')lines.push('Up to 2.5× damage at low HP')
 if(m.name==='Splash')lines.push('Hop to a clear tile')
 else if(m.effect==='swap'&&!m.p)lines.push('Swap with a foe, rock, wall or vines')
 else if(m.name==='Dig')lines.push('Burrow to an empty tile and hit adjacent Pokémon')
 else if(statGroups[m.effect])lines.push(statWords(m.effect)+' · '+turnsText(m.arg))
 else if(m.effect==='stun')lines.push('Stun · skip next turn · break charge')
 else if(statusText[m.effect])lines.push(conditionName(m.effect)+' · '+turnsText(m.arg))
 else if(m.effect)lines.push(effectText[m.effect]+(m.effect==='weather'?' · '+m.arg:m.arg>1?['push','pull'].includes(m.effect)?' '+m.arg+' tiles':m.effect==='energy'?' +'+m.arg+' EP':'':''))
 if(m.afterHit)lines.push('On hit · user '+statWords(m.afterHit)+' · 2 turns')
 if(m.shape!=='single')lines.push(m.shape+((m.target==='tile'||m.name==='Dig')?' · friendly fire':''))
 if(m.name==='Quick Attack')lines.push('Short recovery')
 if(m.name==='Solar Beam')lines.push(m.delay?timingLabel(m)+' · instant in sun':'Instant in sun')
 else if(m.delay||m.recharge)lines.push(timingLabel(m))
 return lines.join(' • ')
}

