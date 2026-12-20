// A phone can reclaim WebGL even when the tab remains visible. Keep the
// active forecast, keyboard focus and scene intact while Three restores it.
// Use a separate modal so this also works during a conversation or draft.
export function watchGraphics(game,pause,resume){
 const {canvas,stage}=game
 let notice,delay,attempt=0
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  attempt++
  stage.lost=true
  pause()
  if(notice)return
  const panel=notice=document.createElement('dialog')
  panel.className='graphics-pause'
  panel.setAttribute('aria-labelledby','graphics-title')
  panel.setAttribute('aria-describedby','graphics-status')
  panel.innerHTML=`<h2 id="graphics-title" tabindex="-1" autofocus>Restoring the view</h2>
   <p id="graphics-status" role="status">Your device paused 3D graphics. The game will resume here when the view returns.</p>
   <div hidden><button type="button" class="gold">Export current game</button><button type="button" class="secondary">Reload game</button></div>`
  panel.addEventListener('cancel',e=>e.preventDefault())
  panel.addEventListener('keydown',e=>e.stopPropagation())
  document.body.append(panel)
  panel.showModal()
  delay=setTimeout(()=>{
   const message=panel.querySelector('p')
   const [backup,reload]=panel.querySelectorAll('button')
   const canExport=()=>game.ready&&!game.front&&!game.editor&&game.b
   backup.hidden=!canExport()
   backup.onclick=async()=>{
    const saved=canExport()&&await game.extra('exportCurrent',[])
    message.textContent=saved?'Check your downloads for the backup. Reloading opens the main menu.':
     'The current view can’t be exported. Reloading will leave unsaved changes behind.'
   }
   let asked=false
   reload.onclick=()=>{
    if(asked)return location.reload()
    message.textContent='Reloading opens the main menu. Any unsaved progress will be lost. You can keep waiting here.'
    reload.textContent='Confirm reload'
    asked=true
   }
   panel.querySelector('div').hidden=false
  },2800)
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  if(!notice)return
  const stamp=attempt
  stage.lost=false
  stage.watchSize()
  // Show a fresh frame before allowing a tap on Confirm. A second loss
  // during recovery must leave the pause screen in place.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(stamp!==attempt||!notice)return
   clearTimeout(delay)
   notice.close()
   notice.remove()
   notice=null
   resume()
  }))
 })
}
