import {conducts,weatherRules,fixedDamage,moves,moveInfo,color,typeItems} from './rules.js'
import {species,derive} from './roster.js'
import {explain} from './terms.js'
import {badge,typeIcon} from './ui.js'
import {esc,btn,label,cost,ico} from './icons.js'

// Plain-language tactical notes for effects whose targeting isn't obvious.
const notes={
 sleep:'Damage wakes a sleeping Pokémon. A turn lost to sleep grants Alert, blocking sleep and flinching until it acts.',
 flinch:'Interrupt a charge and cost the target a turn. A turn lost to flinching grants Alert, blocking sleep and flinching until it acts.',
 warp:'Pick an empty tile. You can pass right through walls.',
 dash:'Leap beside the target when there is room. Bosses attack from their own tile.',
 interrupt:'Break charge before the opposing move lands.',
 drain:'You only get HP back for damage to opponents.',
 ferry:'Choose a teammate beside you. Cross to an empty tile and bring your teammate along.',
 push:'A fall of two or more levels can hurt the target.',
 pull:'Pull a foe off its tile to stop a charged move.',
 throw:'Check the landing tile before you throw.',
 swap:'You take its spot. Check both landing tiles for danger.',
 wall:'Place cover on a clear tile. Blocks movement and direct attacks.',
 vines:'Block a clear tile with vines. Fire can burn them away.',
 copy:'Copy a nearby ally or foe’s appearance, types, moves, Ability, movement and non-HP stats. Keep your HP, EP, item and status. Recall or faint to revert. You can’t copy Ditto or an already transformed Pokémon.',
 struggle:'Hits any type. Lose ¼ of max HP. A last resort for Ditto when it can’t copy anyone, or from round 10 when both teams are stuck with only immune targets.',
 splash:'Electric attacks can spread through the new water.',
 cloud:'Keep your team away from the cloud.',
 pit:'Lower the ground. Nearby water may flood the lowered tile.',
 ignite:'Light dry ground. Rain or water can douse the flames.',
 break:'Destroy loose cover on affected tiles.',
 shift:'Bring an ally to an open tile next to the user.'
}
function moveMechanic(m,level){
 if(m.name==='Earthquake')return 'The user stays safe. Hit grounded Pokémon, even allies, and break cover within two tiles of the target.'
 if(m.name==='Seismic Toss')return 'At this level, a hit costs the target '+level+' HP. It won’t hit a Ghost type.'
 if(m.effect==='haze')return 'Both sides lose their boosts and drops. Ailments, screens and weather stay in place.'
 if(m.effect==='smog')return 'Protect, Substitute and Poison immunity stop the reset. No poison cloud.'
 if(m.effect==='wish')return 'Watch the turn order. An opponent can take the healing, too!'
 if(m.effect==='synthesis')return 'Utility Umbrella treats sun and rain as clear skies.'
 if(m.effect==='rest')return 'A Lum Berry keeps you awake. Taking damage wakes you up.'
 if(m.effect==='pivot')return 'Choose who steps in. If you’re trapped, miss or have no ready reserve, you stay.'
 if(m.effect==='baton')return 'Your teammate gets your stat drops too. It won’t get your Substitute.'
 if(m.effect==='weather')return weatherRules[m.arg]
 if(m.effect==='protect')return 'Protect and Detect share a cooldown. Feint and Haze still work.'
 if(m.effect==='pursuit')return 'Stay on the field to catch the target if it backs away or switches out.'
 if(m.effect==='seed')return 'Stay on the field to get the HP. Grass types can’t be seeded.'
 if(m.effect==='berry')return 'Take the Berry’s effect for yourself. A Lum Berry clears your ailments.'
 if(m.effect==='help')return 'Choose another ally. Seismic Toss deals fixed damage, so it won’t hit harder.'
 if(m.p<0)return 'Restores up to '+(level-m.p)+' HP at this level.'
 if(m.effect==='chain')return 'Also hits up to two other foes within two squares of your target.'
 if(m.name==='Solar Beam')return 'Sunlight skips the charge. A beam already charging keeps its place in the turn order.'
 if(m.name==='Splash')return 'Hop over gaps and obstacles.'
 if(m.name==='False Swipe')return 'Watch for burn, poison or a dangerous tile. They can still make your target faint.'
 if(m.name==='Flail')return 'The less HP you have, the harder this hits.'
 if(m.name==='Dig')return 'The hit lands next to you, so check for teammates before you dig.'
 if(m.name==='Quick Attack')return 'Your next turn comes sooner.'
 if(notes[m.effect])return notes[m.effect]
 return ''
}
// A move can do several things. In particular a pivot, push or trap does
// not prevent its element from changing the field or spreading the hit.
export function moveNote(m,level){
 const action=moveMechanic(m,level)
 let terrain=''
 if(conducts(m))terrain='The hit spreads through connected water. It can hurt your teammates and you.'
 else if(m.p>0){
  if(m.type==='Ice')terrain='Freeze water into a temporary crossing.'
  if(m.type==='Water'&&m.effect!=='splash')terrain='Puts out fires. Low ground can flood.'
  if(m.type==='Fire')terrain='Thaws ice. Can burn grass or vines unless it’s raining.'
  if(m.type==='Poison'&&!['smog','cloud'].includes(m.effect))terrain='Leaves a poison cloud on the tiles it hits.'
  if(['Rock','Fighting'].includes(m.type)&&m.effect!=='break')terrain='Breaks cover on the tiles it hits.'
 }
 return [action,terrain].filter(Boolean).join(' ')
}
const comparisonStats=[
 ['max','HP','Maximum HP'],['attack','Attack'],['defense','Defense'],
 ['spAttack','Sp. Atk','Special Attack'],['spDefense','Sp. Def','Special Defense'],['speed','Speed']
]
const damageStat=m=>m.p>0&&!fixedDamage(m)?({Physical:'attack',Special:'spAttack'})[m.category]:undefined
function statStrip(values,pair){
 const cells=comparisonStats.map(([key,short,title=short])=>{
  const used=pair.filter(m=>damageStat(m)===key)
  const accessible=title+(used.length?', used by '+used.map(m=>m.name).join(' and '):'')
  return `<div data-stat="${key}"${used.length?' class="in-use"':''}><dt aria-label="${esc(accessible)}">${short}</dt><dd>${values[key]}</dd></div>`
 }).join('')
 return `<dl class="move-stats" aria-label="Current Pokémon stats">${cells}</dl>`
}
function moveFacts(partner,k,caption,d){
 const m=moves[k],s=species[partner.id],hit=!!damageStat(m)
 const same=hit&&s.types.includes(m.type),held=hit&&typeItems[partner.held]===m.type
 const use=fixedDamage(m)?'Fixed HP · uses level':hit?m.category==='Physical'?'Attack '+d.attack+' vs Defense':'Sp. Atk '+d.spAttack+' vs Sp. Def':'Status move'
 const note=moveNote(m,partner.level)
 return `<article class="move-facts" style="--tone:${color(m.type)}">
  <div class="between">${label(caption)}${cost(m.c)}</div>
  <h3>${typeIcon(m.type,20)} ${esc(m.name)}</h3>
  <div class="row">${badge(m.type)}<b>${m.effect==='haze'?'Entire field':m.r?m.r+' tile'+(m.r===1?'':'s'):'Self'}</b></div>
  <p>${explain(moveInfo(m),m)}</p>
  ${note?'<p>'+explain(note)+'</p>':''}
  <div class="move-source">${explain(use)}${same?'<span>'+explain('Same type +18%')+'</span>':''}${held?'<span>'+esc(partner.held)+' +15%</span>':''}</div>
 </article>`
}
export function reviewMoves(m,k,i,hint='Relearn either move for free in Party.',risk=''){
 // A support-only partner is legal. Make it deliberate in Party,
 // at level-up and in the Move Reminder without imposing another slot.
 const options=m.moves.length<4?[...m.moves,null]:m.moves
 const staged={...m,moves:options.map((name,j)=>j===i?k:name).filter(Boolean)}
 const attacks=staged.moves.filter(name=>moves[name].p>0)
 const caution=!attacks.length?'These four moves deal no direct damage. Bring a partner who can attack.':
  attacks.length===1&&attacks[0]==='False Swipe'?'False Swipe will be the only attack. It always leaves at least 1 HP.':''
 const values=derive(m)
 const nextDefense=m.held==='Assault Vest'?derive(staged).spDefense:values.spDefense
 const item=nextDefense===values.spDefense?'':'Assault Vest '+(nextDefense<values.spDefense?'inactive':'active')+' · Sp. Def '+values.spDefense+' → '+nextDefense
 const note=[caution,item,esc(risk)].filter(Boolean).join(' ')
 const warning=note?`<div class="kit-warning" role="status">${ico('TriangleAlert',17)}<span>${note}</span></div>`:''
 const slots=options.map((name,j)=>{
  if(!name)return btn('compareSlot:'+j,ico('Plus',16)+'<span>Empty slot</span>',j===i?'active':'','Use empty slot','aria-pressed="'+(j===i)+'"')
  const t=moves[name].type
  return btn('compareSlot:'+j,typeIcon(t,16)+'<span>'+esc(name)+'</span>',j===i?'active':'',name,'aria-pressed="'+(j===i)+'" style="--tone:'+color(t)+'"')
 }).join('')
 return `${statStrip(values,[moves[m.moves[i]],moves[k]].filter(Boolean))}${warning}<div class="move-duel">${(m.moves[i]?moveFacts(m,m.moves[i],'Current move',values):'<article class="move-facts"><h3>Empty slot</h3><p>No move will be replaced.</p></article>')+moveFacts(m,k,m.moves[i]?'Replacement':'New move',values)}</div>
 <div class="choose-slot">${label(m.moves.length<4?'Choose a slot':'Choose the move to replace')}<div>${slots}</div></div>
 <p class="note">${esc(hint)}</p>`
}

