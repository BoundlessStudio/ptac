import {price,add} from './campaign.js'
import {items,balls} from './rules.js'

export const souvenir='Premier Ball'
export const forSale=k=>typeof k==='string'&&Object.hasOwn(items,k)&&k!==souvenir&&k!=='Master Ball'
export const earnsBall=k=>k!==souvenir&&balls.includes(k)
export const sellPrice=k=>Math.floor(items[k][1]/2)

// Wallet and Bag counts must stay within the range supported by save files.
const ceiling=100_000_000
export function capacity(c,k,buy){
 if(k==='Master Ball'||typeof k!=='string'||!Object.hasOwn(items,k)||buy&&!forSale(k))return 0
 const owned=c.bag[k]||0
 if(!buy)return Math.min(owned,Math.floor((ceiling-c.coins)/sellPrice(k)))
 const space=earnsBall(k)?(ceiling-(c.bag[souvenir]||0))*10+9:ceiling
 return Math.min(ceiling-owned,Math.floor(c.coins/price(c,k)),space)
}

export function quote(c,k,buy,quantity){
 if(typeof buy!=='boolean'||!Number.isInteger(quantity)||quantity<1||quantity>capacity(c,k,buy))return
 const unit=buy?price(c,k):sellPrice(k),total=unit*quantity
 const bonus=buy&&earnsBall(k)?Math.floor(quantity/10):0
 return {k,buy,quantity,unit,total,bonus,after:c.coins+(buy?-total:total),count:(c.bag[k]||0)+(buy?quantity:-quantity)}
}

export function trade(c,k,buy,quantity){
 const receipt=quote(c,k,buy,quantity)
 if(!receipt)return
 c.coins=receipt.after;c.bag[k]=receipt.count
 if(receipt.bonus)add(c,souvenir,receipt.bonus)
 return receipt
}

