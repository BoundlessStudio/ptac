// Frozen opening for the last new stall in the original 539,136 setups.
// Repro with node tests/battle-stress.mjs --settings --case=538241 --trace
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {customBattle} from '../src/challenges.js'
import {active,actions,effectiveness,unit,forecast} from '../src/combat.js'
import {getLearn} from '../src/roster.js'
import {plan,auto} from '../src/ai.js'
import {bannerState,battleRounds} from '../src/objectives.js'

test('The only defender that can hurt Vaporeon takes the stronger angle at Seafoam Falls',()=>{
 const rules=JSON.parse(readFileSync(new URL('./contract/2.1/seafoam-538241.json',import.meta.url),'utf8'))
 assert.equal(rules.seed,3371795243)
 const b=customBattle(rules)
 const advance=()=>{
  auto(b)
  b.events=[]
 }
 for(let i=0;i<35;i++)advance()
 const u=active(b),v=unit(b,1)
 assert.deepEqual([b.round,b.time,bannerState(b).text],[7,647,'Contested'])
 assert.deepEqual([u.name,u.energy,v.name,v.passive,v.hp],['Chansey',1,'Vaporeon','Water Absorb',64])
 const attackers=b.units.filter(w=>w.side&&w.hp&&!w.bench&&actions(w,b).some(m=>m.p>0&&effectiveness(m,v)))
 assert.deepEqual(attackers.map(w=>w.name),['Chansey'])
 const before=structuredClone(b)
 const attack=plan(b)
 assert.deepEqual([attack.i,attack.m?.name,attack.target],[50,'Swift',27],'stronger angle')
 assert.deepEqual(b,before)
 assert.equal(forecast(b,u,attack.m,v,b.tiles[28]).power,27)
 assert.equal(forecast(b,u,attack.m,v,b.tiles[50]).power,34)
 // If Staryu also has a legal answer, the normal shorter route is fine.
 const star=unit(before,5)
 assert.ok(getLearn(rules.custom['1-1']).includes('Ice Beam'))
 star.moves[0]='Ice Beam'
 assert.equal(star.energy,2)
 assert.equal(actions(star,before).find(m=>m.name==='Ice Beam').c,3)
 assert.equal(plan(before).i,28,'another defender can help')
 advance()
 assert.equal(v.hp,30)
 for(let i=0;i<30&&!b.end;i++)advance()
 assert.deepEqual([b.end,b.round,b.time,v.hp],['loss',12,1190,0])
 assert.equal(b.reason,'All your Pokémon fainted.')
})

test('An extra defender pursues the last challenger in snow while a partner guards the banner',()=>{
 const rules=JSON.parse(readFileSync(new URL('./contract/2.1/victory-road-404565.json',import.meta.url),'utf8'))
 assert.equal(rules.seed,2035134143)
 const b=customBattle(rules)
 const advance=()=>{
  auto(b)
  b.events=[]
 }
 for(let i=0;i<68;i++)advance()
 assert.deepEqual([b.label,b.weather,b.round,b.time,bannerState(b).text],['Victory Road','Snow',13,1282,'Enemy control'])
 assert.deepEqual([active(b).name,active(b).i,unit(b,7).name,unit(b,7).i,b.goal],['Exeggutor',42,'Golbat',38,38])
 const uncovered=structuredClone(b)
 unit(uncovered,7).i=40
 assert.equal(bannerState(uncovered).text,'Unclaimed')
 assert.equal(plan(uncovered).i,42,'do not leave an empty banner to pursue')
 assert.equal(plan(b).i,31,'detour while Golbat guards the banner')
 advance()
 assert.equal(unit(b,4).i,31)
 assert.equal(bannerState(b).text,'Enemy control')
 for(let i=0;i<160&&!b.end;i++)advance()
 assert.deepEqual([b.end,battleRounds(b),b.progress],['win',35,3])
})
