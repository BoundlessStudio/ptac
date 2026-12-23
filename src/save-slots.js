// Compare against the actual save that was opened, even across a lengthy
// model load or a confirmation dialog. A timestamp-only refresh is harmless.
export const saveSlots=Object.freeze(Array.from({length:10},(_,i)=>i+1))
export const slotKey=i=>'ptac-kanto-3-'+i
export function stored(k){
 try{return localStorage.getItem(k)}catch{return undefined}
}
export function sameSave(previous,current){
 if(previous===current||previous==null&&current==null)return true
 if(!previous||!current)return false
 try{
  const a=JSON.parse(previous),b=JSON.parse(current)
  if(a?.journey!=='kanto-3'||b?.journey!==a.journey)return false
  delete a.saved;delete b.saved
  return JSON.stringify(a)===JSON.stringify(b)
 }catch{return false}
}
export const observeSlot=i=>({slot:i,value:stored(slotKey(i))})
export function changedSlot(stamp,i){
 if(!stamp||stamp.slot!==i)return true
 const current=stored(slotKey(i))
 // In a browser with disabled storage, writes can still go to memory.
 return current!==undefined&&!sameSave(stamp.value,current)
}
export const conflictMessage='Another tab changed this slot. Saving is paused here. Export this game or save it to another slot to keep both.'
export function watchSlot(app){
 if(!app.autosave||app.front||!app.slotVersion||!changedSlot(app.slotVersion,app.slot))return false
 app.autosave=false
 app.slotConflict=true
 app.toast(conflictMessage,8500)
 return true
}
export function selectSlot(app,stamp,hold=false){
 app.slot=stamp.slot
 app.slotVersion=stamp
 app.slotConflict=app.invalidSnapshot=app.storageWarning=false
 app.autosave=!hold
}
export function checkConfirmation(app,i){
 const stamp=app.confirmedSlot
 app.confirmedSlot=null
 if(!changedSlot(stamp,i))return stamp
 app.saveMenu()
 app.toast('This slot changed while you were deciding. Check the new save before choosing again.',7000)
}
