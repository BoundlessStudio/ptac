import {fieldParty} from './kanto-fixtures.mjs'
import {helper,verify,save} from './kanto-path.mjs'

export function profileSave(){
 const c=fieldParty(21,[1,25,16,25,132,9])
 c.cityStep=5
 // Two Pikachu, different moves and level, one shiny. Two KOs stay in place.
 const [first,flash,bird,spark,ditto,blast]=c.order
 c.box[flash].nickname='Flash'
 Object.assign(c.box[spark],{nickname:'Sunny',luminous:true,condition:0,level:9})
 c.box[blast].condition=0
 c.box[bird].nickname='Morning Star'
 c.order=[bird,spark,first,ditto,flash,blast]
 c.bag['Thunder Stone']=2
 for(let i=0;i<55;i++){
  const m=c.box[helper(c,25,6+(i*11)%7)]
  m.nickname='Luma '+String(i+1).padStart(2,'0')
  m.favorite=true
  if(i===22)m.condition=0
 }
 c.box[helper(c,1)].nickname='Linden'
 c.box[helper(c,16)].nickname='Harbor'
 verify(c)
 return save(c)
}
