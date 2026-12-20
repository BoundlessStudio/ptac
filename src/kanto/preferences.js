// Profile preferences live outside the three campaign slots. Never adopt
// or remove progress from a previous edition.
const cache=new Map()
const read=k=>{
 try{return cache.get(k)??globalThis.localStorage?.getItem(k)}
 catch{return cache.get(k)}
}
const mark=k=>{
 cache.set(k,'1')
 try{globalThis.localStorage?.setItem(k,'1')}catch{}
}
export const resetNotice=()=>!read('ptac-kanto-3-reset-seen')&&[1,2,3].some(n=>!!read('pwt-story-v2-'+n)||!!read('ptac-kanto-2-'+n))
export const acknowledgeReset=()=>mark('ptac-kanto-3-reset-seen')
export const lessonKnown=id=>!!read('ptac-kanto-3-taught-'+id)
export const markLesson=id=>mark('ptac-kanto-3-taught-'+id)
