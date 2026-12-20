import {test} from 'node:test'
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {createMon,derive} from '../src/roster.js'
import {reviewMoves} from '../src/move-guide.js'

const stats=['max','attack','defense','spAttack','spDefense','speed']
const inspect=(m,k,i)=>{
 const before=structuredClone(m),html=reviewMoves(m,k,i),d=derive(m)
 assert.deepEqual(m,before)
 const strip=html.split('</dl>')[0]
 assert.match(strip,/^<dl class="move-stats" aria-label="Current Pokémon stats">/)
 assert.doesNotMatch(strip,/move-duel|kit-warning/)
 const cells=[...strip.matchAll(/<div data-stat="(\w+)"( class="in-use")?><dt aria-label="([^"]+)">([^<]+)<\/dt><dd>(\d+)<\/dd><\/div>/g)]
 assert.deepEqual(cells.map(x=>x[1]),stats)
 assert.deepEqual(cells.map(x=>x[4]),['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed'])
 const values=cells.map(x=>+x[5])
 assert.deepEqual(values,stats.map(key=>d[key]))
 for(const [,key,lit,aria] of cells){
  const uses=[m.moves[i],k].filter(k=>k!=='Seismic Toss'&&moves[k].p>0&&({Physical:'attack',Special:'spAttack'})[moves[k].category]===key)
  assert.equal(!!lit,uses.length>0)
  assert.equal(aria.includes('used by'),!!uses.length)
  for(const name of uses)assert.ok(aria.includes(name))
 }
 return values
}

test('Compare the actual individual including held stat modifiers, nature, training, level and IVs',()=>{
 const b=createMon(1,17,43)
 b.nature='Wild';b.iv.fill(0)
 b.moves=['Vine Whip','Acid Spray','Synthesis','Sleep Powder']
 const base=inspect(b,'Vine Wall',0)
 const other=createMon(1,22,945)
 other.skills=[1,2,3,4]
 other.iv.fill(3)
 const readings=inspect(other,'Acid Spray',0)
 assert.ok(base.every((n,i)=>readings[i]!==n))
 assert.notDeepEqual(inspect({...other,skills:[]},'Acid Spray',0),readings)
 for(const [i,held] of ['Leftovers','Muscle Band','Eviolite','Wise Glasses','Assault Vest','Choice Scarf'].entries()){
  const nature=['Gentle','Spirited','Bold','Modest','Calm','Curious'][i]
  const iv=base.map(()=>0);iv[i]=3
  const result=inspect({...b,nature,held,iv},'Vine Wall',1)
  assert.deepEqual(result.map((n,j)=>n-base[j]),base.map((_,j)=>i===2&&j===4?13:j===i?[11,10,21,10,6,56][i]:0))
 }
})

test('Physical, special, both, status or healing. Test every candidate move against all four replacement slots',()=>{
 const b=createMon(1,20)
 b.moves=['Vine Whip','Acid Spray','Synthesis','Sleep Powder']
 for(const k of Object.keys(moves))for(let slot=0;slot<4;slot++)inspect(b,k,slot)
 assert.equal(moves.Synthesis.p<0,true)
 const fixed=reviewMoves(b,'Seismic Toss',2)
 assert.match(fixed,/Fixed HP · uses level/)
 assert.doesNotMatch(fixed,/class="in-use"| vs Defense/)
 const support=reviewMoves(b,'Vine Wall',2)
 assert.doesNotMatch(support,/class="in-use"| vs Sp\. Def| vs Defense/)
 assert.match(support,/sun|weather/i)
 assert.match(reviewMoves(b,'Acid Spray',0).replace(/<[^>]+>/g,''),/Attack \d+ vs Defense[\s\S]+Sp\. Atk \d+ vs Sp\. Def/)
})
