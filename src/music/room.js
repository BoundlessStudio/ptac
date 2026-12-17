import {btn,esc,ib,ico,artFace,pad} from '../icons.js'
import {atlasFocus} from '../story.js'
import {piece,songs} from './catalog.js'

// Only existing field art and the standard portrait sheet are used.
const covers={
 route209:['valley',25],
 opening:['valley',133],story:['atlas',7],lesson:['coast',9],prep:['valley',133],
 wild:['valley',19],battle:['canyon',6],gym:['fen',65],boss:['cave',150],
 danger:['cinder',94],victory:['skyreach',149],defeat:['cave',104],
 vale:['valley',1],strand:['coast',131],range:['canyon',95],fen:['fen',49],
 isles:['cinder',59],winter:['winter',87],reach:['skyreach',18],crown:['crown',148],
 centre:['valley',113],finale:['crown',150],ending:['skyreach',151]
}
const album=(id,night=false)=>piece(id,night,true)
const time=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60))
const meter=Array.from({length:14},()=>'<i></i>').join('')
const cover=({id,region},night)=>{
 const [scene,no]=covers[id],loc=night&&atlasFocus[region]
 const art=night?'atlas-night':scene
 const anchor=n=>Math.max(0,Math.min(100,(n-17)/.66))
 const pos=loc?'background-size:290%;background-position:'+anchor(loc[0])+'% '+anchor(loc[1])+'%':''
 return `<div class="score-art" aria-hidden="true" style="background-image:url(assets/${art}.webp);${pos}">
  <div class="peak-left">${meter}</div>
  <div class="record">${artFace(no,128)}</div>
  <div class="peak-right">${meter}</div>
 </div>`
}
function layout(){
 const rows=songs.map(({title,label,id},i)=>btn('listen:'+i,
  '<span class="seq">'+pad(i+1)+'</span><span class="track-words"><b>'+esc(title)+'</b><small>'+esc(label)+'</small></span><span class="track-duration">'+time(album(id).duration)+'</span>',
  'track-row',title+' · '+label)).join('')
 return `<div class="music-desk">
  <div class="record-view">
   <div class="album-art"></div>
   <div class="record-label" aria-live="polite"><div class="overline"></div><h3></h3></div>
   <div class="record-seek">
    <span class="current-time">0:00</span>
    <input type="range" data-opt="listenSeek" min="0" max="60" step=".1" value="0" aria-label="Song position">
    <span class="end-time"></span>
   </div>
   <div class="record-buttons">
    ${ib('listen:previous','SkipBack','Previous track','skip-track',20)}
    ${ib('listen:toggle','Play','Play','play-track',24)}
    ${ib('listen:next','SkipForward','Next track','skip-track',20)}
   </div>
   <div class="listen-volume">
    ${ico('Volume2',17)}
    <input type="range" data-opt="listenVolume" min="0" max="1" step=".01" aria-label="Preview volume">
   </div>
   ${btn('listen:night','','room-night','Night arrangement','hidden')}
   ${btn('listen:lift',ico('SkipForward',15)+'Final phase','room-night','Play the key change and final phase','hidden')}
  </div>
  <nav class="repertoire" aria-label="Tracks">${rows}</nav>
 </div>`
}
function progress(g){
 const audio=g.audio,room=audio.room
 if(!room)return
 const root=g.modal
 const s=audio.position
 const seek=root.querySelector('[data-opt="listenSeek"]')
 if(!seek)return
 if(!seek.matches(':active'))seek.value=s
 seek.style.setProperty('--played',seek.value/seek.max*100+'%')
 seek.setAttribute('aria-valuetext',time(s))
 const current=root.querySelector('.current-time')
 if(current.textContent!==time(s))current.textContent=time(s)
 if(!audio.ctx||g.settings.reduced||!room.playing)return
 // Read the playing mix, so the bars settle on rests and between tracks.
 if(!room.meter){
  const m=room.meter=audio.ctx.createAnalyser()
  m.fftSize=1024;m.minDecibels=-69;m.maxDecibels=-16;m.smoothingTimeConstant=.68
  room.bins=new Uint8Array(m.frequencyBinCount)
  audio.music.connect(m)
 }
 room.meter.getByteFrequencyData(room.bins)
 for(let k=0;k<14;k++){
  const scale=room.meter.fftSize/audio.ctx.sampleRate
  let v=0
  for(let i=Math.floor(69*scale*1.42**k);i<Math.ceil(69*scale*1.42**(k+1));i++)
   v=Math.max(v,room.bins[i]||0)
  const h=(.08+v/285).toFixed(2)
  room.bars[k].style.setProperty('--peak',h)
  room.bars[27-k].style.setProperty('--peak',h)
 }
}
function paint(g,focusRow=false){
 const room=g.audio.room,root=g.modal,entry=songs.find(s=>s.id===room.id),song=album(room.id,room.night)
 const el=q=>root.querySelector(q)
 const picture=el('.album-art')
 if(picture.dataset.cover!==song.key){
  picture.innerHTML=cover(entry,room.night);picture.dataset.cover=song.key
  room.bars=picture.querySelectorAll('i')
 }
 picture.classList.toggle('is-playing',room.playing&&!g.settings.reduced)
 el('.record-label h3').textContent=song.title
 el('.record-label .overline').textContent=entry.label+(room.night?' · Night':'')
 el('.end-time').textContent=time(song.duration)
 el('[data-opt="listenSeek"]').max=song.duration.toFixed(2)
 const level=el('[data-opt="listenVolume"]')
 level.value=room.level
 level.style.setProperty('--played',room.level*100+'%')
 const control=el('.play-track'),text=room.playing?'Pause':'Play'
 control.title=text;control.setAttribute('aria-label',text)
 control.innerHTML=ico(text,24)
 const night=el('.room-night')
 night.hidden=!entry.alternate
 if(entry.alternate){
  const label='Switch to '+album(room.id,!room.night).title
  night.title=label;night.setAttribute('aria-label',label)
 }
 el('[data-act="listen:lift"]').hidden=entry.id!=='finale'
 night.setAttribute('aria-pressed',String(room.night))
 night.innerHTML=ico(room.night?'Moon':'Sun',16)+(room.night?'Night':'Day')
 const list=el('.repertoire')
 for(const [i,row] of [...list.children].entries()){
  const selected=songs[i]===entry
  row.setAttribute('aria-current',String(selected))
  row.querySelector('.seq').innerHTML=selected&&room.playing?ico('Music',16):pad(i+1)
  const take=album(songs[i].id,selected&&room.night)
  row.querySelector('.track-duration').textContent=time(take.duration)
  row.querySelector('.track-words b').textContent=take.title
  row.title=take.title+' · '+songs[i].label
  row.setAttribute('aria-label',row.title)
  if(selected&&focusRow)row.scrollIntoView({block:'nearest'})
 }
 progress(g)
}
// Shared track links open paused. Never redirect a story or battle.
export function openMusicLink(g){
 if(!g.front||!['title','musicRoom'].includes(g.page))return
 const match=songs.find(s=>location.hash==='#music/'+s.id)
 if(!match)return
 if(g.page!=='musicRoom')musicRoom(g,null,match.id)
 else{
  g.audio.audition(match.id,false,0,false)
  paint(g,true)
 }
}
export function musicRoom(g,action,selected){
 if(!g.front)return
 const sound=g.audio
 if(!action){
  if(!window.AudioContext){g.toast('To play music, open the game in a Web Audio browser.');return}
  g.dialog('musicRoom','Music room',layout(),{width:808,cls:'listening',label:'Legends of the Wild'})
  sound.enterRoom(()=>musicRoom(g,'next'),selected,()=>paint(g))
  paint(g,!!selected)
  // Rotating the device can shrink the list below the selected row.
  // Only adjust on resize, so browsing other songs stays under user control.
  const list=g.modal.querySelector('.repertoire')
  g.musicResize=new ResizeObserver(()=>{
   const row=list.querySelector('[aria-current="true"]')
   if(!row||!list.isConnected)return
   const box=list.getBoundingClientRect(),r=row.getBoundingClientRect()
   if(r.top<box.top||r.bottom>box.bottom)row.scrollIntoView({block:'center'})
  })
  g.musicResize.observe(list)
  g.musicTimer=setInterval(()=>progress(g),g.settings.reduced?240:60)
  return
 }
 const r=sound.room
 if(!r||g.page!=='musicRoom')return
 if(action==='toggle')sound.audition(r.id,r.night,sound.position,!r.playing)
 else if(action==='lift'&&r.id==='finale'){
  sound.audition('finale',false,piece('showdown').duration)
 }
 else if(action==='night'){
  const song=album(r.id,r.night)
  if(!song||!songs.some(s=>s.id===r.id&&s.alternate))return
  const pos=sound.position/song.duration*album(r.id,!r.night).duration
  sound.audition(r.id,!r.night,pos,r.playing)
 }else{
  const n=songs.findIndex(s=>s.id===r.id)
  const i=action==='next'?(n+1)%songs.length:action==='previous'?(n+songs.length-1)%songs.length:+action
  if(!songs[i])return
  sound.audition(songs[i].id,r.night&&songs[i].alternate)
 }
 paint(g,action==='previous'||action==='next')
}
export function musicInput(g,el){
 const sound=g.audio,r=sound.room
 if(!r)return
 if(el.dataset.opt==='listenVolume'){
  r.level=+el.value;el.style.setProperty('--played',r.level*100+'%');sound.toggle()
 }else if(el.dataset.opt==='listenSeek'){
  sound.audition(r.id,r.night,+el.value,r.playing);progress(g)
 }
}
export function exitMusic(g){
 if(!g.audio.room)return
 clearInterval(g.musicTimer)
 g.musicResize.disconnect();g.musicResize=null
 if(g.audio.room.meter)g.audio.music.disconnect(g.audio.room.meter)
 g.audio.leaveRoom()
 if(location.hash.startsWith('#music/')){
  try{history.replaceState(history.state,'',location.href.split('#')[0])}catch{}
 }
}

