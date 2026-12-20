import {battlefield,incomingBattle} from './field-fixture.mjs'
import {at} from '../src/boards.js'

export function readyToStop(){
 const {b,a,v,w,g}=incomingBattle()
 b.casts[0].name='Solar Beam'
 b.casts[1].name='Skull Bash'
 v.at=59
 w.i=at(b,2,3).i
 a.moves=['Feint','Hypnosis','Thunder Wave','Storm Call']
 return {b,a,v,w,g}
}
export function lowEnergy(){
 const {b,a}=battlefield({team:[25,50,7],enemy:[1,4,2],options:{fieldLimit:2}})
 const [, ,reserve,first,next]=b.units
 for(const v of b.units)if(v.reserve)v.restAt=0
 first.at=8;next.at=11
 a.energy=0
 a.moves=['Solar Beam','Thunder Wave','Quick Attack','Surf']
 return {b,a,reserve,first,next}
}
export function threeThreats(){
 const {b,a}=battlefield({team:[25,50],enemy:[9,20,6]})
 const rivals=b.units.slice(2)
 rivals.forEach((v,i)=>{v.moves=['Swift'];v.energy=v.cap;v.i=at(b,4+i%2,2+i).i})
 return {b,a,rivals,t:at(b,3,2)}
}
