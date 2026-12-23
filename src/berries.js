// A Berry takes the ordinary held-item slot. The battle owns its copy.
// Campaign wins, blackouts and confirmed returns spend triggered items.
export const berries={
 'Sitrus Berry':['If damage leaves half HP or less, restore ¼ of max HP. Single use.',36],
 'Lum Berry':['Stop the next ailment, such as sleep or poison. Doesn’t block stat drops. Single use.',30],
 'Leppa Berry':['Recover 3 EP when a move spends the last EP. Single use.',28]
}
export const isBerry=k=>typeof k==='string'&&Object.hasOwn(berries,k)
export const sitrusHeal=(v,hp)=>v.held==='Sitrus Berry'&&hp>0&&hp<=v.max/2?Math.max(1,Math.floor(v.max/4)):0

// Effects are evaluated on the real or projected battle, never on a party
// member in storage. A lethal hit cannot trigger a revive.
export function takeBerry(v,trigger){
 if(!v.hp||v.reserve||!isBerry(v.held))return
 const name=v.held,receipt={uid:v.uid,i:v.i,name}
 if(name==='Sitrus Berry'&&trigger==='hp'){
  const hp=sitrusHeal(v,v.hp)
  if(!hp)return
  v.hp+=hp
  receipt.heal=hp;receipt.effect='+'+hp+' HP'
 }else if(name==='Lum Berry'&&trigger?.status){
  receipt.prevented=trigger.status
  receipt.effect='Prevented '+trigger.status
 }else if(name==='Leppa Berry'&&trigger==='ep'&&!v.energy){
  const gain=Math.min(v.cap,3)
  if(!gain)return
  v.energy=gain;receipt.energy=gain;receipt.effect='+'+gain+' EP'
 }else return
 v.held='';v.berryUsed=name
 return receipt
}

export const spentHeld=v=>v.sashUsed?'Focus Sash':isBerry(v.berryUsed)?v.berryUsed:''
export function spentHolders(b,team){
 return b.units.filter(v=>!v.side&&!v.npc&&v.deployed&&Number.isInteger(v.index)&&
  spentHeld(v)&&team[v.index]?.held===spentHeld(v))
}
export function spendHeldItems(b,team){
 for(const v of spentHolders(b,team))team[v.index].held=''
}

