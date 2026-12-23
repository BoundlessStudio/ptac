import {esc,ico} from '../icons.js'
import {species} from '../roster.js'
import {fieldStatus} from '../status-ui.js'
import {lasting,party} from './care.js'

const conditions={
 burn:['BRN','Flame','#ffad83'],poison:['PSN','FlaskRound','#ecb5ff'],
 paralysis:['PAR','Zap','#ffe283'],toxic:['TOX','FlaskRound','#f8aafb'],sleep:['SLP','Moon','#afcdff'],faint:['KO','HeartPulse','#ffb3b0']
}
export function partnerAlert(m,index){
 const keys=Object.keys(m.fieldAilments||{}).filter(key=>lasting.includes(key)&&m.fieldAilments[key])
 const faint=m.condition===0
 if(!faint&&!keys.length)return
 const [code,icon,color]=conditions[faint?'faint':keys[0]]
 const status=faint&&keys.length?'Fainted, '+fieldStatus({...m,condition:1}):fieldStatus(m)
 const name=(index+1)+' · '+(m.nickname||species[m.id].name)
 const text=name+' · '+status
 const extra=keys.length+Number(faint)>1
 const mark='<em aria-hidden="true" class="k-ail'+(extra?' multiple':'')+'" style="--condition:'+color+'">'+
  ico(icon,13)+'<b>'+code+'</b></em>'
 return {text,mark,faint}
}

// The shortcut is a single button. Keyboard and pointer users get the
// same list as a tap on Party, including a way to clear each condition.
export function partyCare(c){
 const alerts=party(c).map(partnerAlert).filter(Boolean)
 if(!alerts.length)return ''
 const care=alerts.some(a=>!a.faint)?(c.bag?.['Full Heal']?'Full Heal or Full Restore for conditions':'Full Restore for conditions'):''
 const revive=alerts.some(a=>a.faint)?'Revive for fainted Pokémon':''
 return '<span class="k-care-list">'+alerts.map(a=>'<span>'+esc(a.text)+'</span>').join('')+
  '<small>Visit a Pokémon Center for free care, or open the Bag. Use '+[care,revive].filter(Boolean).join(' and ')+'.</small></span>'
}
