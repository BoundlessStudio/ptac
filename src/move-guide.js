import {moves,moveInfo,color,typeItems} from './rules.js'
import {species,derive} from './roster.js'
import {explain} from './terms.js'
import {badge,typeIcon} from './ui.js'
import {esc,btn,label,cost,ico} from './icons.js'

// Plain-language tactical notes for effects whose targeting isn't obvious.
const notes={
 sleep:'Damage wakes a sleeping Pokémon. A turn lost to sleep grants Alert, blocking sleep and stun until it acts.',
 stun:'Interrupt a charge and cost the target a turn. A turn lost to stun grants Alert, blocking sleep and stun until it acts.',
 warp:'Move to a clear tile, bypassing intervening obstacles.',
 dash:'Leap beside the target when there is room. Guardians attack from their own tile.',
 interrupt:'Break charge before the opposing move lands.',
 drain:'Recover half the damage dealt to opposing Pokémon.',
 ferry:'Choose an adjacent ally. Cross to an empty tile and bring it with you.',
 push:'Shove away from the user. A drop of two levels or more may cause fall damage.',
 pull:'Draw closer to the user. Moving a target breaks its charge.',
 throw:'Throw the target behind the user if there is an open tile.',
 swap:'Displace the target by trading places. A move with no power can also exchange loose cover.',
 wall:'Place cover on a clear tile. Blocks movement and direct attacks.',
 vines:'Block a clear tile with vines. Fire can burn them away.',
 sacrifice:'Lose 15% of max HP on impact. This cost cannot make the user faint.',
 copy:'Copy a nearby ally or foe’s appearance, types, moves, Ability, movement and non-HP stats. Keep your HP, EP, item and status. Recall or faint to revert. You can’t copy a wisp, Ditto or an already transformed Pokémon.',
 struggle:'Only available when there’s no Pokémon on the field to copy. Hits any type and costs a quarter of your max HP.',
 mist:'Hide allies from distant direct attacks.',
 splash:'Flood low ground. A follow-up Electric attack can spread through it.',
 cloud:'Leave a poison cloud on affected tiles.',
 pit:'Lower the ground. Nearby water may flood the lowered tile.',
 summon:'Call a wisp onto an open tile.',
 ignite:'Light dry ground. Rain or water can douse the flames.',
 break:'Destroy loose cover on affected tiles.',
 shift:'Bring an ally to an open tile next to the user.'
}
export function moveNote(m,level){
 if(m.p<0)return 'Restores up to '+(level-m.p)+' HP at this level.'
 if(m.effect==='chain')return 'Arc to up to two nearby foes.'+(m.type==='Electric'?' Connected water can carry the hit to allies.':'')
 if(m.name==='Solar Beam')return 'Sunlight skips the charge. A beam already charging keeps its place in the turn order.'
 if(m.name==='Splash')return 'Hop over a gap or obstacle to land on a clear tile.'
 if(m.name==='False Swipe')return 'The hit always leaves at least 1 HP. Check for burn, poison and hazards before you weaken a wild Pokémon.'
 if(m.name==='Flail')return 'The less HP you have, the harder this hits.'
 if(m.name==='Dig')return 'Burrow to an open tile and strike adjacent Pokémon, including allies.'
 if(m.name==='Quick Attack')return 'Leap beside the target. Short recovery brings the next turn forward.'
 if(notes[m.effect])return notes[m.effect]
 if(m.type==='Electric'&&m.p>0)return 'An Electric attack can spread through connected water, including to allies.'
 if(m.type==='Ice'&&m.p>0)return 'Freeze water into a temporary crossing.'
 if(m.type==='Water'&&m.p>0)return 'Extinguish flames and flood low ground.'
 if(m.type==='Fire'&&m.p>0)return 'Burn grass or vines and thaw ice. Rain weakens Fire moves.'
 if(m.type==='Poison'&&m.p>0)return 'Affected tiles leave a poison cloud.'
 return ''
}
function moveFacts(partner,k,caption){
 const m=moves[k],s=species[partner.id],d=derive(partner),hit=m.p>0
 const same=hit&&s.types.includes(m.type),held=hit&&typeItems[partner.held]===m.type
 const use=hit?m.category==='Physical'?'Attack '+d.attack+' vs Defense':'Sp. Atk '+d.spAttack+' vs Sp. Def':'Status move'
 const note=moveNote(m,partner.level)
 return `<article class="move-facts" style="--tone:${color(m.type)}">
  <div class="between">${label(caption)}${cost(m.c)}</div>
  <h3>${typeIcon(m.type,20)} ${esc(m.name)}</h3>
  <div class="row">${badge(m.type)}<b>${m.r?m.r+' tile'+(m.r===1?'':'s'):'Self'}</b></div>
  <p>${explain(moveInfo(m))}</p>
  ${note?'<p>'+explain(note)+'</p>':''}
  <div class="move-source">${explain(use)}${same?'<span>'+explain('Same type +18%')+'</span>':''}${held?'<span>'+esc(partner.held)+' +15%</span>':''}</div>
 </article>`
}
export function reviewMoves(m,k,i,hint='You can relearn any of these moves for free in Party.'){
 // A support-only partner is legal. Make it deliberate in Party,
 // at level-up and in the Move Reminder without imposing another slot.
 const attacks=m.moves.map((name,j)=>j===i?k:name).filter(name=>moves[name].p>0)
 const note=!attacks.length?'These four moves deal no direct damage. Bring a partner who can attack.':
  attacks.length===1&&attacks[0]==='False Swipe'?'False Swipe will be the only attack. It always leaves at least 1 HP.':''
 const warning=note?`<div class="kit-warning" role="status">${ico('TriangleAlert',17)}<span>${note}</span></div>`:''
 const slots=m.moves.map((name,j)=>{
  const t=moves[name].type
  return btn('compareSlot:'+j,typeIcon(t,16)+'<span>'+esc(name)+'</span>',j===i?'active':'',name,'aria-pressed="'+(j===i)+'" style="--tone:'+color(t)+'"')
 }).join('')
 return `${warning}<div class="move-duel">${moveFacts(m,m.moves[i],'Current move')+moveFacts(m,k,'Replacement')}</div>
 <div class="choose-slot">${label('Choose the move to replace')}<div>${slots}</div></div>
 <p class="note">${esc(hint)}</p>`
}

