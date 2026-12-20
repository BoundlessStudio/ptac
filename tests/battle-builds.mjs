// Growth is evaluated independently of damage. Verify that every possible
// path through four training choices adds exactly its displayed bonuses,
// combined with every nature and every currently equippable item.
import assert from 'node:assert/strict'
import {ids,species,createMon,derive,skillPoints} from '../src/roster.js'
import {gear,natures,moves} from '../src/rules.js'
import {trainingOptions} from '../src/training.js'
import {movementBudget,speedDelay} from '../src/combat.js'
import {battleStat} from '../src/battle-stats.js'
const personality={
 Bold:['defense',3],Curious:['speed',6],Gentle:['max',8],Spirited:['attack',3],
 Patient:['cap',2],Wild:['jump',1],Modest:['spAttack',3],Calm:['spDefense',3]
}
const boosts={
 Eviolite:[['defense','spDefense'],150],'Muscle Band':[['attack'],110],'Wise Glasses':[['spAttack'],110],
 'Assault Vest':[['spDefense'],150],'Choice Scarf':[['speed'],150]
}
const equipment=['',...Object.keys(gear)]
const paths=[[]]
for(let tier=0;tier<4;tier++){
 for(const prefix of paths.filter(p=>p.length===tier))for(const branch of [0,1])paths.push([...prefix,2*tier+branch])
}
assert.equal(paths.length,31)
assert.deepEqual([...natures].sort(),Object.keys(personality).sort())
assert.equal(equipment.length,41)
for(const name of Object.keys(boosts))assert.ok(gear[name])
const clocks={weather:'Clear'}
const keys=['max','attack','defense','spAttack','spDefense','speed','steps','jump','cap']
const levels={
 up:{stages:{attack:1,spAttack:1,defense:1,spDefense:1,speed:1},stats:1.5,rate:1.5},
 down:{stages:{attack:-1,spAttack:-1,defense:-1,spDefense:-1,speed:-1},stats:2/3,rate:2/3},
 high:{stages:{attack:6,spAttack:6,defense:6,spDefense:6,speed:6},stats:4,rate:4},
 low:{stages:{attack:-6,spAttack:-6,defense:-6,spDefense:-6,speed:-6},stats:1/4,rate:1/4}
}
let combinations=0,gates=0
for(const id of ids){
 const s=species[id],options=trainingOptions(s.types)
 for(const skills of paths){
  const first=Math.max(1,4*skills.length)
  for(const level of [first,55]){
   const mon={...createMon(id,level,431*id+level),skills}
   assert.equal(skillPoints(mon),level===55?4-skills.length:0)
   if(level!==55&&skills.length){
    const pending={...mon,skills:skills.slice(0,-1)}
    assert.equal(skillPoints({...pending,level:level-1}),0)
    assert.equal(skillPoints(pending),1)
    gates++
   }
   const [hp,atk,def,spa,spd,spe]=mon.iv
   const trained={
    max:Math.round(s.hp+3.2*level+hp),
    attack:s.atk+Math.floor(level*1.2)+atk,defense:s.def+Math.floor(level*.75)+def,
    spAttack:s.spa+Math.floor(level*1.2)+spa,spDefense:s.spdDef+Math.floor(level*.75)+spd,
    speed:s.spd+spe,steps:s.spd>=131?5:s.spd>=97?4:3,
    jump:(['climb','jump'].includes(s.mode)?3:1)+Number(s.stage>0),cap:6
   }
   for(const i of skills)for(const {key,value} of options[i])trained[key]+=value
   for(const nature of natures){
    mon.nature=nature
    const [k,n]=personality[nature],want={...trained}
    want[k]+=n
    for(const held of equipment){
     mon.held=held
     const a=derive(mon)
     const bonus=boosts[held]
     const on=bonus&&(held!=='Eviolite'||s.evolutions.length)&&(held!=='Assault Vest'||mon.moves.every(k=>moves[k].p>0))
     const base=on?bonus[0].map(k=>want[k]):null
     if(on)for(const key of bonus[0])want[key]=Math.round(want[key]*bonus[1]/100)
     for(const key of keys)if(a[key]!==want[key]){
      assert.fail(JSON.stringify({id,level,skills,nature,held,key,got:a[key],expected:want[key]}))
     }
     for(const {stages,stats,rate} of Object.values(levels)){
      a.status={};a.stages=stages
      for(const key of ['attack','spAttack','defense','spDefense']){
       if(battleStat(a,key,clocks)!==Math.round(want[key]*stats))assert.fail('staged '+key+' on '+s.name)
      }
      const next=Math.max(37,Math.round(9500/(want.speed*rate)))
      assert.equal(speedDelay(clocks,a),next)
      assert.equal(movementBudget(a),want.steps)
     }
     if(on)bonus[0].forEach((k,i)=>want[k]=base[i])
     combinations++
    }
   }
  }
 }
}
assert.equal(combinations,151*31*2*8*41)
assert.equal(gates,151*30)
console.log('Training',combinations,'species / training path / level / nature / equipment combinations ·',gates,'unlock checks')
