import {statLabels,statText,statGroups,statWords,turnsText,changes,conditionName,resetsStats} from './battle-stats.js'
import {berries} from './berries.js'
import {ballStock} from './balls.js'
export {balls} from './balls.js'
// Pure definitions used by the simulator, editor and inspection UI.
import {familiarMoves,twoStageMoves,stageOdds} from './field-moves.js'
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
 Rain:'Water +25%, Fire −30%. Puts out flames. Wet sand costs walkers an extra step.',
 Sun:'Fire +25%, Water −30%. Solar Beam fires instantly. Fire spreads. Floods recede quickly.',
 Snow:'Ice +25%. Water freezes. Most walkers spend an extra step. Range limit 4 before height bonuses. Keen Eye keeps full range.',
 Sandstorm:'Rock and Ground +20%. Range limit 3 before height bonuses. Keen Eye keeps full range. Lose 4 HP each round unless Rock, Ground, Steel or protected by Sand Veil or Magic Guard.',
 Thunder:'Electric +30%. Lightning hits the marked tile and connected water for 12 HP each round. Ground types and Magic Guard take no damage. Lightning Rod raises Sp. Atk. Volt Absorb heals.'
}
// Keep change previews short enough to read above the confirmation buttons.
// The Weather button opens the complete list of modifiers and exceptions.
export const weatherShift={
 Clear:'Weather bonuses and penalties end.',
 Rain:'Flames go out. Water hits harder.',
 Sun:'Solar Beam fires instantly. Flames spread.',
 Snow:'Water freezes. Most long-range moves lose reach.',
 Sandstorm:'Watch your range. Some Pokémon lose 4 HP each round.',
 Thunder:'Lightning hits the marker and connected water each round.'
}
export const dangerousWeather=sky=>sky==='Thunder'||sky==='Sandstorm'
export const terrainRules={
 grass:'Meadow grass catches fire. Vines take root here.',
 road:'A steady path. Fire can still reach this tile.',
 water:'Costs most walkers an extra step. Spreads Electric attacks. Ice moves can freeze it.',
 ice:'A frozen crossing. Fire attacks melt it.',
 bridge:'A sturdy crossing. Fault line won’t lower it.',
 wood:'A wooden crossing. When the flames burn out, it turns to water. Rain can save it.',
 sand:'Rain slows most walkers here. Fault line can lower the ground.',
 snow:'Deep snow costs most walkers an extra step. Ice types walk normally.',
 marsh:'Like water, a marsh can freeze or spread electricity. Most walkers need an extra step.',
 lava:'Hot lava hurts most Pokémon on the ground. Fire types can cross safely.',
 stone:'Stone gives no bonus on its own. Attack from two levels higher to reach one extra tile with a ranged move.',
 void:'Open air. No Pokémon can stop here.'
}
export const typeItems={Charcoal:'Fire','Mystic Water':'Water','Miracle Seed':'Grass',Magnet:'Electric','Sharp Beak':'Flying','Soft Sand':'Ground','Twisted Spoon':'Psychic','Dragon Fang':'Dragon','Black Belt':'Fighting','Hard Stone':'Rock','Metal Coat':'Steel','Spell Tag':'Ghost','Silver Powder':'Bug','Poison Barb':'Poison','Never-Melt Ice':'Ice','Silk Scarf':'Normal','Black Glasses':'Dark','Fairy Feather':'Fairy'}
export const evolutionItems=['Linking Cord','Thunder Stone','Fire Stone','Water Stone','Leaf Stone','Moon Stone']
const originalGear={
 'Linking Cord':['Evolve Kadabra, Machoke, Graveler or Haunter without a trade.',120],
 ...berries,
 'Big Root':['Heal 30% more from draining moves, Leech Seed, Ingrain and Aqua Ring.',65],
 'Heavy-Duty Boots':['Avoid damage from lava and burning ground. Poison clouds can’t poison you. Water still slows walkers.',90],
 Metronome:['Repeat the same attack for +20% damage each time, up to +40%. A different move or a switch resets it.',70],
 Eviolite:['Defense and Sp. Def +50% while this Pokémon can still evolve.',75],
 'Muscle Band':['Attack +10% for physical moves.',80],
 'Wise Glasses':['Sp. Atk +10% for special moves.',80],
 'Assault Vest':['Sp. Def +50% with only damaging moves equipped. Inactive with status moves.',75],
 'Catching Charm':['Gives the thrower 12 extra catch points before the usual limits.',100],
 'Choice Scarf':['Speed +50%. After attacking, only that move is available until recall.',95],
 'Utility Umbrella':['Sun and rain won’t change Fire or Water damage you deal or take. Dry Skin and Synthesis act as if skies are clear.',100],
 'Leftovers':['Restore 1/16 of max HP at the start of each turn.',130],
 'Shell Bell':['Restore 1 HP per 8 damage dealt to foes, rounded up.',120],
 'Expert Belt':['Super effective attacks deal 15% more damage.',140],
 ...Object.fromEntries(Object.entries(typeItems).map(([k,t])=>[k,[t+' attacks deal 15% more damage.'+(t==='Fighting'?' Seismic Toss still uses your level.':''),95]])),...Object.fromEntries(evolutionItems.slice(1).map(s=>[s,['Use this in the Bag or Gear & evolution to evolve a Pokémon that needs it.',110]])),
}
const extraGear={
 'Float Stone':['Move 1 extra Step each turn. Doesn’t stack with Winged Boots.',90],
 'Magic Balloon':['Gain 1 Jump and ignore the first extra Step of terrain cost each turn.',85],
 'Charging Charm':['Finish moving at least 3 tiles from your starting tile to deal 20% more melee damage this turn.',110],
 'Buddy Barrier':['When you Guard, adjacent allies take 20% less attack damage until your next turn. Doesn’t stack with Friend Guard.',130],
 'Rescue Hood':['Healing moves restore 25% more HP to teammates. No bonus for healing yourself.',100],
 'Rocky Helmet':['When an adjacent physical attack hits you, the attacker loses 10% of its max HP. Once per attack.',110],
 'Focus Sash':['At full HP, survive a knockout hit from a move with 1 HP. Single use.',65]
}
// Append to the saved item order. Inventory menus can put the new choices first.
export const gear={...originalGear,...extraGear}
export const fieldGear=gear
export const equipment=[...Object.keys(extraGear),...Object.keys(originalGear).filter(k=>!evolutionItems.includes(k)&&!typeItems[k]&&!berries[k])]
export const tactics={
 'Eject Button':['Relocate to an empty tile within 3 spaces. Your turn ends there.',65],
 'Slow Smoke':['Enemies on the chosen tile and adjacent tiles lose 1 Step for 2 turns. Minimum 1 Step.',45],
 'Siren Song':['Draw single-target attacks from enemies within 3 tiles until your next turn, if they can target you. Bosses are immune.',45],
 'Winged Boots':['Gain 1 Step for your next 3 turns. Doesn’t stack with Float Stone.',35],
 'Fluffy Tail':['Stop one wild Pokémon from moving on its next turn. It can still attack.',35]
}
export const vitamins={Protein:'attackUp',Iron:'defenseUp',Calcium:'spAttackUp',Zinc:'spDefenseUp',Carbos:'haste'}
export const baseMedicines=['Potion','Full Restore','Ether','Revive']
export const medicines=[...baseMedicines,'Full Heal']
export const battleSupplies=[...medicines,...Object.keys(tactics),...Object.keys(vitamins)]
export const items={
 Potion:['Restore up to 32 HP. Works during sleep, but can’t revive a fainted Pokémon.',20], 'Full Restore':['Heal to full HP and clear ailments. Stat changes stay. Can’t revive a fainted Pokémon.',55],
 Revive:['Choose any fainted Pokémon. Restores half HP and, in battle, half EP.',70], Ether:['Recover up to 5 EP and clear ailments. Stat changes stay.',20],
 'Full Heal':['Cure ailments. In battle, also prevent new ailments until the target’s next turn.',30],
 ...tactics,
 ...Object.fromEntries(Object.entries(vitamins).map(([k,s])=>[k,['Raise '+statLabels[changes[s].stat]+' by one stage in battle.',45]])),
 ...ballStock,
 ...gear
}
export const natures=['Bold','Curious','Gentle','Spirited','Patient','Wild','Modest','Calm']
export const natureText=['+3 Defense','+6 Speed','+8 HP','+3 Attack','+2 EP','+1 climb','+3 Sp. Atk','+3 Sp. Def']
export const statusText={
 paralysis:'Speed is halved for turn recovery. Does not skip a turn or cancel a charge.',
 flinch:'Interrupts a charge and costs the next turn. Grants Alert after the missed turn.',
 seed:'Loses ⅛ of its max HP each turn. The Pokémon that planted the seed gets that HP while on the field.',
 toxic:'Badly poisoned. Damage rises from 1/16 to 4/16 of max HP over four turns.',
 bind:'Move at most one step. Can’t switch out. Lose 1/16 of max HP each turn.',
 grounded:'Cannot fly over hazards or avoid Ground attacks.',
 confusion:'Attacking costs ⅛ of your max HP. Use a status move or wait to avoid the damage.',
 help:'The next attack deals 50% more damage. Using this twice won’t double the boost. Fixed damage stays the same.',
 reflect:'Halves damage from physical attacks until it expires or is broken.',
 screen:'Light Screen halves damage from special attacks until it expires or is broken.',
 protect:'Stops incoming moves until your next turn. Feint and Haze get through. Wait one turn before using Protect or Detect again.',
 aquaRing:'Restores 1/16 of max HP at the start of each turn.',
 ingrain:'Roots in place and restores ⅛ max HP every turn. No voluntary switching.',
 pursuit:'Takes a follow-up hit for retreating or switching before the end of its next turn.',
 burn:'Loses 7% of max HP at the start of each turn, rounded up.',poison:'Loses 1/8 of max HP each turn.',
 snare:'Move one tile you could normally reach, even in snow. Speed and attack range stay the same.',...statText,
 alert:'Blocks new sleep and flinching until this Pokémon takes its next action.',
 recharge:'Misses the next turn after a powerful attack. Switching and healing cannot remove it.',
 veil:'Cannot be targeted from more than two spaces away.',sleep:'Misses turns until sleep ends or damage wakes it. A missed turn grants Alert.',
 slowSmoke:'Move 1 fewer Step each turn, to a minimum of 1.',
 sirenSong:'Draws eligible single-target attacks from enemies within 3 tiles.',
 wingedBoots:'Move 1 extra Step each turn. Doesn’t stack with Float Stone.',
 fluffyTail:'Cannot move this turn. Can still attack.',
 fullHeal:'Protected from new ailments until the next turn.',
 guard:'Incoming damage is halved until the next turn.'
}
export const effectText={
 rest:'Recover all HP, clear ailments, then sleep for two turns',
 synthesis:'Heal ½ of max HP in clear skies, ⅔ in sun or ¼ in other weather',
 wish:'Heal whoever stands on this tile in 50 ticks for half the user’s max HP',
 berry:'Eat the target’s held Berry before it triggers',recoil:'Recoil for ¼ damage dealt',
 substitute:'Spend ¼ max HP to create a decoy that takes hits and blocks ailments',
 pivot:'After a hit, switch if a reserve is ready and recall is legal',
 baton:'Switch and pass your stat boosts and drops to the next Pokémon',
 haze:'Clear all stat stages on the field, including your team’s. Bypasses Protect and Substitute.',
 smog:'Clear the target’s boosts and drops on a direct hit.',
 push:'Shove away',pull:'Draw closer',throw:'Throw the target behind you if there’s room',dash:'Leap beside the target',swap:'Exchange positions',
 warp:'Teleport to an empty tile',ferry:'Carry a teammate to a new tile',drain:'Recover half damage dealt',
 cleanse:'Clear ailments',interrupt:'Break charge',copy:'Become an ally or foe until recalled',
 struggle:'Last resort · Take ¼ of max HP in recoil',
 wall:'Raise stone cover',vines:'Grow a vine barrier',pit:'Dig a trench',
 break:'Shatter cover',chain:'Arc to nearby enemies',splash:'Flood nearby low ground',ignite:'Light ground on fire',
 cloud:'Leave a poison cloud',weather:'Change weather',shift:'Move an ally beside you',
 ...Object.fromEntries(Object.keys(statusText).map(s=>[s,s[0].toUpperCase()+s.slice(1)]))
}
export const moves={}
function targetOf(p,effect){
 if(effect==='haze')return 'field'
 if(!p&&statGroups[effect])return changes[statGroups[effect][0]].up?'ally':'enemy'
 if(effect==='wish')return 'wish'
 if(['paralysis','seed','toxic','confusion','burn'].includes(effect)&&p===0)return 'enemy'
 if(['help','reflect','screen','protect','substitute','aquaRing','ingrain','baton'].includes(effect))return 'ally'
 if(p<0||['haste','cleanse','shift'].includes(effect))return 'ally'
 if(['wall','vines','warp','ferry'].includes(effect))return 'empty'
 if(effect==='copy')return 'pokemon'
 return ['swap','throw','dash'].includes(effect)?'enemy':'tile'
}
for(const [name,type,category,p,r,c,effect='',arg=1,shape='single',delay=0,afterHit] of familiarMoves){
 moves[name]={name,type,category,p,r,c,effect,arg,shape,delay,target:targetOf(p,effect),...(afterHit?{afterHit}:{})}
 if(statGroups[effect]||afterHit)moves[name].stages=twoStageMoves.has(name)?2:1
 if(stageOdds[name])moves[name].stageChance=stageOdds[name]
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
// Fixed HP still counts as an attack, including for type immunity and switches.
export const fixedDamage=m=>m.name==='Seismic Toss'
export const meleeAttack=m=>m.r===1&&m.category==='Physical'&&m.p>0&&!fixedDamage(m)
export const conducts=m=>m.type==='Electric'&&!m.item&&m.p>0
export const sameTypeBonus=(u,m)=>m.p>0&&m.effect!=='struggle'&&!fixedDamage(m)&&u.types.includes(m.type)
export const coverageMove=(s,m)=>m.p>0&&m.type!=='Normal'&&!s.types.includes(m.type)
export const altersStats=m=>!!(statGroups[m.effect]||m.afterHit||resetsStats(m))
export function moveInfo(m){
 const lines=m.category?[m.category]:[]
 if(m.p&&!fixedDamage(m)&&!['synthesis','rest','wish'].includes(m.effect))lines.push(m.p>0?m.p+' power':'Heal '+(-m.p)+' HP + your level')
 if(m.name==='False Swipe')lines.push('Leaves at least 1 HP')
 if(m.name==='Flail')lines.push('Up to 2.5× damage at low HP')
 if(m.name==='Feint')lines.push('Hits through Protect and Detect')
 if(m.name==='Bite')lines.push('Flinch · interrupt and skip one turn')
 else if(m.effect==='paralysis')lines.push('Paralysis · Speed −50% · '+turnsText(m.arg))
 else if(m.effect==='help')lines.push('Partner’s next attack +50% · until used or recalled')
 else if(m.effect==='pursuit')lines.push('Half a hit extra if the target moves farther away or switches next turn')
 else if(m.effect==='bind')lines.push('Trap · one step, no switches, 1/16 HP per turn · '+turnsText(m.arg))
 else if(m.effect==='protect')lines.push('Block incoming moves until next turn · wait one turn to use again')
 else if(m.effect==='confusion')lines.push('Confuse · attacking costs ⅛ HP · '+turnsText(m.arg))
 else if(m.effect==='seed')lines.push('Drain ⅛ max HP each turn · '+turnsText(m.arg))
 else if(m.effect==='toxic')lines.push('Bad poison · lose 1/16 more of max HP each turn · '+turnsText(m.arg))
 else if(m.effect==='reflect'||m.effect==='screen')lines.push((m.effect==='reflect'?'Physical':'Special')+' damage −50% · '+turnsText(m.arg))
 else if(m.effect==='ingrain'||m.effect==='aquaRing')lines.push((m.effect==='ingrain'?'Rooted · +⅛':'Heal +1/16')+' HP each turn · '+turnsText(m.arg))
 else if(m.effect==='grounded')lines.push('Removes flight and Ground immunity · '+turnsText(m.arg))
 else if(m.name==='Splash')lines.push('Hop to a clear tile')
 else if(m.effect==='swap'&&!m.p)lines.push('Swap with a foe, rock, wall or vines')
 else if(m.name==='Dig')lines.push('Burrow to an empty tile and hit adjacent Pokémon')
 else if(statGroups[m.effect])lines.push(statWords(m)+' · until switched or reset')
 else if(resetsStats(m))lines.push(effectText[m.effect])
 else if(statusText[m.effect])lines.push(conditionName(m.effect)+' · '+turnsText(m.arg))
 else if(m.effect)lines.push(effectText[m.effect]+(m.effect==='weather'?' · '+m.arg:m.arg>1&&m.effect!=='rest'?['push','pull'].includes(m.effect)?' '+m.arg+' tiles':m.effect==='energy'?' +'+m.arg+' EP':'':''))
 if(m.afterHit)lines.push('On hit · user '+statWords(m)+' · until switched or reset')
 if(m.shape!=='single')lines.push(m.shape+((m.target==='tile'||m.name==='Dig')?' · friendly fire':''))
 if(['Fire Spin','Whirlpool'].includes(m.name))lines.push('Trap · one step, no switches, 1/16 HP per turn · 2 turns')
 if(['Brick Break','Psychic Fangs'].includes(m.name))lines.push('Breaks Reflect and Light Screen')
 if(fixedDamage(m))lines.push('Fixed damage equal to level')
 if(conducts(m))lines.push('Connected water can hit allies')
 if(m.name==='Quick Attack')lines.push('Short recovery')
 if(m.name==='Solar Beam')lines.push(m.delay?timingLabel(m)+' · instant in sun':'Instant in sun')
 else if(m.delay||m.recharge)lines.push(timingLabel(m))
 return lines.join(' • ')
}

