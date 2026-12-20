// This script only appears in the local human test kit. No real browser save
// or preference should be touched. Reload always returns to the same lineup.
;(()=>{
 const message=document.getElementById('loadtext')
 const fail=()=>{
  message.textContent='Could not start an isolated practice. Go back to the encounter list.'
  document.getElementById('retryLoad').hidden=false
 }
 try{
  const raw=document.getElementById('checkpoint').textContent
  const sample=JSON.parse(raw)
  const prefix='ptac-'+sample.journey+'-'
  const memory=new Map([
   [prefix+'1',raw],[prefix+'slot','1'],
   ['pwt-options',JSON.stringify({sound:false,difficulty:sample.b.difficulty})]
  ])
  const store={
   get length(){return memory.size},
   key(i){return [...memory.keys()][i]??null},
   getItem(k){return memory.get(String(k))??null},
   setItem(k,v){memory.set(String(k),String(v))},
   removeItem(k){memory.delete(String(k))},
   clear(){memory.clear()}
  }
  Object.defineProperty(window,'localStorage',{value:store})
  if(window.localStorage!==store)throw Error('Practice requires in-memory storage.')
  const watch=new MutationObserver(()=>{
   const go=document.querySelector('[data-act="continueSlot:1"]')
   if(go&&!go.disabled&&document.getElementById('boot').classList.contains('gone')){
    watch.disconnect()
    requestAnimationFrame(()=>go.click())
   }
  })
  watch.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','disabled']})
  const js=document.createElement('script')
  js.onerror=fail
  js.src='assets/game.js'
  document.head.append(js)
 }catch{fail()}
})()
