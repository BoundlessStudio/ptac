import {saveSlots,slotKey,stored,sameSave} from './save-slots.js'
import {restoreSave,encodeSave} from './saves.js'
import {whereabouts} from './kanto/atlas.js'

// Keep a session copy for export when file:// storage is disabled or full.
export const temporary=new Map()
export function raw(k){
 const value=stored(k),draft=temporary.get(k)
 return draft&&(value===undefined||sameSave(value,draft.base))?draft.value:value??null
}
const parse=value=>{try{return JSON.parse(value)}catch{return null}}
export const read=k=>parse(raw(k))
export const occupied=i=>raw(slotKey(i))!=null
export function write(k,data){
 const value=typeof data==='string'?data:JSON.stringify(data)
 try{localStorage.setItem(k,value);temporary.delete(k);return true}
 catch{temporary.set(k,{value,base:stored(k)});return false}
}
export function slotEntry(slot){
 const value=raw(slotKey(slot))
 return {slot,data:restoreSave(parse(value)),value}
}
export const getSlot=n=>slotEntry(n).data

export function saveTitle(d){
 const c=d.c
 const place=d.towerDraft?'Battle Tower draft':d.b?.label||
  (c.league?'League match '+(c.league.n+1)+' / 5':c.puzzle?whereabouts(c).name+' · Field puzzle':whereabouts(c).name)
 return c.trainer.name+' · '+place
}
export function progressText(d){
 const c=d.c,n=c.badges.length
 return [n+' Badge'+(n===1?'':'s'),c.caught.length+' caught',c.ending?'Champion':null,c.commitment].filter(Boolean).join(' · ')
}

// A received save must make it to persistent storage before we retire the
// link or load the journey. Never hide an existing slot behind a failed write.
export function storeTransfer(destination,save){
 const slot=destination?.slot
 if(!saveSlots.includes(slot))throw Error('Choose a destination slot.')
 const key=slotKey(slot),value=encodeSave({...save,saved:Date.now()})
 if(!value)throw Error('Couldn’t verify the transferred save. Your slots are unchanged.')
 if(!sameSave(destination.value,raw(key)))throw Error('This slot changed in another tab. Review the updated slots and choose again.')
 try{localStorage.setItem(key,value)}
 catch{throw Error('Couldn’t store this save. Check browser storage and free space, then try again. Your link is still available.')}
 temporary.delete(key)
 write('ptac-kanto-3-slot',slot)
 return {slot,value}
}
