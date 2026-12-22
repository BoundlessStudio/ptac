import {fieldSave,fieldParty} from './kanto-fixtures.mjs'
import {battle,wait} from '../src/combat.js'
import {newCampaign,party} from '../src/campaign.js'
import {at} from '../src/boards.js'
import {createMon} from '../src/roster.js'

export function lineup({two=false,follow=false,limit=2,size=6,rivalBench=false}={}){
 const c=fieldParty()
 c.box.push(createMon(133,5,68),createMon(143,5,31))
 c.caught=c.seen=c.box.map(m=>m.id)
 c.order=[...c.order,4,5].slice(0,size)
 const b=battle({team:party(c),enemy:rivalBench?[40,9,139]:[40,9],fieldLimit:limit,level:5,wild:false,manual:true})
 for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
 const [a,g]=b.units,[v,w]=b.units.filter(u=>u.side)
 b.time=0;b.round=1;b.nextRound=105;b.cur=a.uid
 b.events=[];b.actions=0
 a.hp=1;a.i=at(b,3,4).i;a.at=0;g.i=at(b,3,two?3:6).i;g.at=37
 if(two)g.hp=1
 if(limit===3){b.units[2].i=at(b,1,4).i;b.units[2].at=42}
 for(const bench of b.units.filter(u=>u.reserve)){bench.restAt=0;bench.energy=2}
 v.i=at(b,6,4).i;v.at=76;v.moves[0]='Future Sight'
 w.i=at(b,6,2).i;w.at=79;w.moves[0]='Solar Beam'
 b.casts=[{uid:v.uid,i:a.i,name:'Future Sight',at:14}]
 if(follow)b.casts.push({uid:w.uid,i:a.i,name:'Solar Beam',at:22})
 return fieldSave(b,c)
}

// Each replacement steps onto the tile hit by the next Future Sight.
// With three knockouts the field is full. A fourth leaves the tile open.
export function sharedKnockouts(count=4){
 const d=lineup({limit:3}),{b}=d
 b.bag.Revive=1
 for(const v of b.units)if(!v.side&&v.reserve)v.hp=1
 const cast=b.casts[0]
 b.casts=Array.from({length:count},(_,i)=>({...cast,at:14+5*i}))
 wait(b,false)
 return d
}

