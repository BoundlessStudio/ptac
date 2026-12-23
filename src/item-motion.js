// A handoff belongs to the user. Consumption and recovery belong to the
// recipient, even when the same partner occupies both roles.
const items={
 Potion:['spray','look','refresh',0x4ae69c],
 'Full Restore':['restore','look','refresh',0xffcd48],
 'Full Heal':['cleanse','notice','shake',0x77ffdf],
 Ether:['energy','look','notice',0x5dcafa],
 Revive:['revive','notice','rise',0xffce4b],
 'Eject Button':['eject','spring','land',0xff806a],
 'Slow Smoke':['smoke','shake','flinch',0x9383af],
 'Siren Song':['song','snarl','snarl',0xff86ca],
 'Winged Boots':['boots','spring','spring',0x70dbff],
 'Fluffy Tail':['lure','look','curious',0xffce89],
 Protein:['strength','look','snarl',0xff6148],
 Iron:['brace','look','windup',0x89afd6],
 Calcium:['focus','look','windup',0xaf88ff],
 Zinc:['veil','look','refresh',0x77d5ed],
 Carbos:['speed','look','spring',0xffbf48]
}
export const itemMotions=Object.fromEntries(Object.entries(items).map(([name,[kind,give,receive,tint]])=>
 [name,{kind,give,receive,tint,vitamin:['strength','brace','focus','veil','speed'].includes(kind)}]))

export function itemPose(a,choices){
 return choices.find(key=>a.actions[key])||'idle'
}
export function giverPose(a,item){
 if(item.kind==='eject'||item.kind==='boots')return itemPose(a,['spring','notice','walk'])
 if(item.kind==='song')return itemPose(a,['snarl','shake','notice'])
 return itemPose(a,[item.give,'notice','look','windup','walk'])
}
export function recipientPose(a,item){
 if(item.kind==='revive')return itemPose(a,['rise','refresh','land','notice'])
 if(item.kind==='lure')return itemPose(a,['curious','look','notice','shake'])
 if(item.kind==='speed')return itemPose(a,['spring','run'])
 if(item.kind==='strength')return itemPose(a,['snarl','victory','shake'])
 if(item.kind==='brace'||item.kind==='focus')return itemPose(a,['windup','notice','look','land'])
 return itemPose(a,[item.receive,'refresh','notice','look','shake'])
}
