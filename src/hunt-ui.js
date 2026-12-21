import {blockedCatch,freeSpaces,boxFull} from './capacity.js'
import {artFace,btn,esc,ico} from './icons.js'
import {canRun,expedition,need,revealExpedition} from './campaign.js'
import {modeBlock} from './challenges.js'
import {unit} from './combat.js'
import {wildStars} from './collection.js'
import {ballCount} from './balls.js'
import {trailForecast} from './trails.js'
import {species} from './roster.js'

// A briefing belongs to one booked group. Rest or travel replaces it, even
// when the next group happens to be in the same place. Never reveal a group
// on a rejected tap. The booking reference stays out of the battle save.
export function confirmHunt(app,ctx){
 const {c}=app
 if(!app.home||app.page!=='brief'||app.preview!==ctx||!c.hunt||c.hunt!==ctx.booking)return
 if(modeBlock(c,'wild')||need(c,ctx.expedition))return
 const q=expedition(c),shown=ctx.expedition
 if(!q||q.trail!==shown.trail||q.enemy.join()!==shown.enemy.join())return
 revealExpedition(c,q)
 return {expedition:expedition(c)}
}

export function activeHunt(app){
 if(app.home)return
 const hunt=app.ctx?.expedition?app:app.resume
 if(hunt?.ctx?.expedition&&!hunt.b.end)return hunt
}
const catches=b=>b.captured.map(uid=>unit(b,uid))
const named=v=>(v.luminous?'Shiny ':'')+esc(v.name)
export function catchLoss(b){
 if(b.end!=='loss'||!b.captured.length)return ''
 return '<div class="rare-warning lost-catches"><div><b>Left behind · '+catches(b).map(named).join(', ')+
  '</b><p>A blackout releases this hunt’s catches and changes the trail. Win or use Run on your turn to bring a catch home.</p></div></div>'
}

// A shiny can still be lost after its throw succeeds. Preserve the live
// target warning and let the trainer review a safe exit before enabling Auto.
export function warnBeforeAuto(app){
 const {b,ctx}=app,tracked=unit(b,b.trailUid),stars=wildStars(b)
 const pending=ctx?.expedition?catches(b).filter(v=>v.luminous):[]
 const risk=[...stars]
 if(tracked?.hp&&!stars.includes(tracked))risk.push(tracked)
 if(!pending.length&&!risk.length)return false
 if(app.acting){app.toast('Review the hunt before switching to Auto.');return true}
 const title=risk.length?'Keep hunting '+named(risk[0])+'?':'Protect your shiny catch?'
 const enabled=ctx?.expedition&&app.settings.autoCatch!=='Off'
 const danger=blockedCatch(b)?'PC Storage is full. You cannot catch any more Pokémon on this hunt.':risk.length?(enabled?'Auto Catch will try for ':'Auto battle may knock out ')+risk.map(named).join(' and ')+'. '+
  (ballCount(b.bag)?enabled?'Uses your balls. Auto pauses after three misses per Pokémon.':'Stay in control to weaken wild Pokémon and use Catch.':'You have no Poké Balls left.'):''
 const reminder=pending.length?'A defeat would cost you '+pending.map(named).join(' and ')+'. Win or use Run to bring your catches home.':''
 const run=pending.length&&app.player()&&canRun(b,ctx)
 app.dialog('autoTrail',title,'<div class="region-title">'+artFace(risk[0]||pending[0],68)+
  '<div>'+[danger,reminder].filter(Boolean).map(text=>'<p>'+text+'</p>').join('')+'</div></div>',
  {label:'Wild Pokémon',back:b.replacement?'replaceList':'game',cls:'hunt-exit',width:run?570:465,
   foot:btn('approveAuto',enabled&&risk.length?'Start Auto Catch':'Auto battle anyway','secondary')+(run?btn('runWild','Review Run','secondary'):'')+
    btn('close','Stay in control','gold')})
 app.modal.querySelector('[data-act="close"].gold')?.focus()
 return true
}

// A practice battle can be hiding the hunt we are about to discard.
export function huntExit(app,another=false){
 const hunt=activeHunt(app)
 if(!hunt)return false
 const {b,ctx}=hunt,paused=hunt!==app
 const caught=catches(b)
 const stars=wildStars(b)
 const names=caught.map(v=>(v.luminous?'✦ Shiny ':'')+esc(v.name)).join(', ')
 const run=canRun(b,ctx)&&(paused||app.player())
 app.auto=false;clearTimeout(app.autoTimer)
 const action=another||paused?'wildDepart':'leave'
 const keep=paused?'restoreStory':'close'
 const row=caught.map(v=>'<div>'+artFace(v,38)+'<b>'+(v.luminous?'✦ ':'')+esc(v.name)+'</b></div>').join('')
 app.dialog('huntExit',paused?'Discard your paused hunt?':'Discard this hunt?',`<div class="wild-return">
  <p>${paused?'Starting a new expedition will end practice and discard your paused hunt. ':''}You’ll lose all catches and undo all items used on this expedition.</p>
  ${row?'<h3>Pending catches</h3><div class="wild-catches" aria-label="'+names+'">'+row+'</div>':''}
  ${stars.length?'<p class="rare-warning">Still on the field · '+stars.map(v=>'Shiny '+esc(v.name)).join(', ')+'</p>':''}
  <p>To keep your catches, win the battle or choose Run on your turn. Running takes one hour. Your Pokémon keep their current HP and used items stay spent.</p>
  </div>`,{label:b.label,back:another?'modes':'menu',width:555,cls:'hunt-exit',
  foot:btn(action,'Discard hunt','secondary discard-hunt')+(run?btn('runWild',ico('LogOut',16)+'Review Run','secondary'):'')+
   btn(keep,paused?'Resume hunt':'Keep battling','gold')})
 app.modal.querySelector('.foot .gold').focus({preventScroll:true})
 // A second tap that opened the dialog must never discard a pending catch.
 const discard=app.modal.querySelector('.discard-hunt')
 discard.disabled=true
 setTimeout(()=>{if(discard.isConnected)discard.disabled=false},380)
 return true
}
export function canDiscard(app,cmd){
 if(!activeHunt(app))return true
 return app.page==='huntExit'&&!!app.modal.querySelector('.discard-hunt[data-act="'+cmd+'"]:enabled')
}

export function huntAdvice(c,q,limit){
 const note=trailForecast(c,q,limit)
 const locked=q.locked?'Group scouted · Changes to tracking won’t replace these Pokémon.':
  'Entering Formation or battle locks this group.'
 return [note,locked].filter(Boolean).map(s=>'<p class="hunt-tip">'+esc(s)+'</p>').join('')
}
export function emptyBag(c,q,home){
 if(!q.wild||q.tutorial)return ''
 let notice=''
 if(freeSpaces(c)<q.enemy.length){
  const left=freeSpaces(c)
  const label=left?'Space for '+left+' more '+(left===1?'catch':'catches'):boxFull
  notice='<div class="out-of-balls" role="status"><div><b>'+label+'</b><small>Party and PC share one limit.</small></div>'+
   (home?btn('team:box',ico('Users',16)+'PC Storage','mini'):'')+'</div>'
 }
 if(ballCount(c.bag,q.supplies||q.netLoan||q.emergency))return notice
 return notice+'<div class="out-of-balls" role="status"><div><b>No Poké Balls left</b><small>You can battle, but you cannot catch a Pokémon without a ball.</small></div>'+
  (home?btn('shop:Supplies',ico('ShoppingBag',16)+'Poké Mart','mini'):'')+'</div>'
}
export function trackingNote(app){
 const hunt=activeHunt(app),q=hunt?.ctx.expedition
 if(!q)return ''
 const credit=q.clueTarget||q.trail
 if(!credit)return 'Mark a local species to begin a search in this hunt.'
 const first=species[credit].name
 const safety=q.trail?'Battle warnings follow '+species[q.trail].name+'.':'No local target marked.'
 return 'This hunt counts toward '+first+' on victory. '+safety+(app.c.trail&&app.c.trail!==credit?' The new search starts next hunt.':'')
}
