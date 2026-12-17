// Growth is evaluated independently of damage. Verify that every possible
// path through four training choices adds exactly its displayed bonuses,
// combined with every nature and every currently equippable item.
import assert from 'node:assert/strict'
import {ids,species,createMon,derive,skillPoints} from '../src/roster.js'
import {gear,natures} from '../src/rules.js'
import {trainingOptions} from '../src/training.js'
import {movementBudget,speedDelay} from '../src/combat.js'
import {battleStat} from '../src/battle-stats.js'
const personality={
 Bold:['defense',3],Curious:['speed',6],Gentle:['max',8],Spirited:['attack',3],
 Patient:['cap',2],Wild:['jump',1],Modest:['spAttack',3],Calm:['spDefense',3]
}
const boosts={
 'Amber bell':['max',12],Sailcloth:['steps',1],'Star prism':['cap',2],
 'Iron band':['defense',3],'Fang bead':['attack',4],'Wise glasses':['spAttack',4],
 'Silk vest':['spDefense',3],'Dawn ribbon':['speed',10]
}
const equipment=['',...Object.keys(gear)]
const paths=[[]]
for(let tier=0;tier<4;tier++){
 for(const prefix of paths.filter(p=>p.length===tier))for(const branch of [0,1])paths.push([...prefix,2*tier+branch])
}
assert.equal(paths.length,31)
assert.deepEqual([...natures].sort(),Object.keys(personality).sort())
assert.equal(equipment.length,40)
for(const name of Object.keys(boosts))assert.ok(gear[name])
const clocks={weather:'Clear'}
const keys=['max','attack','defense','spAttack','spDefense','speed','steps','jump','cap']
const levels={
 up:{status:{attackUp:2,spAttackUp:2,defenseUp:2,spDefenseUp:2,haste:2},stats:1.5,rate:1.35},
 down:{status:{attackDown:1,spAttackDown:1,defenseDown:1,spDefenseDown:1,slow:1},stats:2/3,rate:.68}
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
     if(bonus)want[bonus[0]]+=bonus[1]
     for(const key of keys)if(a[key]!==want[key]){
      assert.fail(JSON.stringify({id,level,skills,nature,held,key,got:a[key],expected:want[key]}))
     }
     for(const {status,stats,rate} of Object.values(levels)){
      a.status=status
      for(const key of ['attack','spAttack','defense','spDefense']){
       if(battleStat(a,key,clocks)!==Math.round(want[key]*stats))assert.fail('temporary '+key+' on '+s.name)
      }
      const next=Math.max(37,Math.round(9500/(want.speed*rate)))
      assert.equal(speedDelay(clocks,a),next)
      assert.equal(movementBudget(a),want.steps)
     }
     if(bonus)want[bonus[0]]-=bonus[1]
     combinations++
    }
   }
  }
 }
}
assert.equal(combinations,151*31*2*8*40)
assert.equal(gates,151*30)
console.log('Training',combinations,'species / training path / level / nature / equipment combinations ·',gates,'unlock checks')
