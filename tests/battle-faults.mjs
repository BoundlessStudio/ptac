// Try deliberate, isolated bugs in the battle rules. A bug only counts as
// detected if the original test passed and the changed rule causes a failed
// assertion. A broken import or a drifted line is a setup failure.
import {spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {selection} from './battle-coverage.mjs'
const shim=new URL('./battle-fault-loader.mjs',import.meta.url).href
const dir=new URL('../.work/battle-faults/',import.meta.url)
mkdirSync(dir,{recursive:true})
const stats='combat-stats',changes='battle-stats',game='combat',intent='stat-followups',tweak='battle-coverage',outcome='aim-order'
const tests=[
 ['A boost doubles attack',stats,changes,'up?1.5:2/3','up?2:2/3'],
 ['A drop halves defense',stats,changes,'up?1.5:2/3','up?1.5:.5'],
 ['Lower Speed by half',stats,changes,'up?1.35:.68','up?1.35:.5'],
 ['Double Speed',stats,changes,'up?1.35:.68','up?2:.68'],
 ['Opposites no longer cancel',stats,changes,'if(v.status[opposite])','if(false)'],
 ['Repeated buffs accumulate time',stats,changes,'Math.max(v.status[key]||0,turns)','(v.status[key]||0)+turns'],
 ['Calm Mind raises physical defense',stats,changes,"calmMind:['spAttackUp','spDefenseUp']","calmMind:['spAttackUp','defenseUp']"],
 ['User buffs expire a turn too early',stats,game,'count+Number(immediate&&v===u)','count'],
 ['Switches leave buffs active',stats,game,'clearStats(u)','void 0'],
 ['Boosts granted after a miss',stats,game,'if(drained&&m.afterHit','if(m.afterHit'],
 ['Speed increases walking range',stats,game,'u.status.snare?1:naturalSteps(u)','u.status.snare?1:naturalSteps(u)+(u.status.haste?2:0)'],
 ['Special hits use physical attack',stats,game,"battleStat(u,special?'spAttack':'attack')","battleStat(u,'attack')"],
 ['Special hits use physical defense',stats,game,"battleStat(v,special?'spDefense':'defense')","battleStat(v,'defense')"],
 ['Physical hits ignore defense drops',stats,game,"battleStat(v,special?'spDefense':'defense')","special?battleStat(v,'spDefense'):v.defense"],
 ['Status prevents Alert','turn-recovery',game,'u.status.alert=1','void 0'],
 ['Alert fails on sleep','turn-recovery',game,"v.status.alert&&(s==='sleep'||s==='stun')","v.status.alert&&s==='stun'"],
 ['Delayed hits use expired boosts','charged-stats',game,'endConditions(caster);tickStatus(caster)\n return caster','return caster'],
 ['A charged move fires one tick early','charged-stats',game,'i,at:b.time+m.delay,full','i,at:b.time+m.delay-1,full'],
 ['Type items always activate',tweak,game,'if(gearBoost)factor*=1.15','factor*=1.15'],
 ['Unpayable move in stat example',intent,'stat-preview','if(m.category===category||m.p<=0||m.delay||m.recharge||!affordable(u,m))','if(m.category===category||m.p<=0||m.delay||m.recharge)'],
 ['Defense drop boosts wrong category',intent,'assists',"defenseDown:'Physical'","defenseDown:'Special'"],
 ['Ignore incoming Sitrus remedy',intent,'teamwork','return after\n}',"return projectImpact({...b,units:b.units.map(x=>x.held==='Sitrus Berry'?{...x,held:''}:x)},u,m,t)\n}"],
 ['Wrong KO after battle item',outcome,'orders',"result.push(hit.ko?'KO'","result.push(hit.damage>=u.hp?'KO'"],
 ['Show the pre-attack barrier',outcome,'orders','layerLabel(field)','layerLabel(b)'],
 ['Keep contested banner after KO',outcome,'orders','bannerState(field)','bannerState(b)'],
 ['A projected hit removes its charge target immediately',outcome,game,'if(move.delay)return\n const caster=active(b),turn={}','if(false)return\n const caster=active(b),turn={}'],
 ['Lost queued attacks on old save','modern-combat','move-names','c.name=currentName(c.name)','void 0'],
 ['Missed legacy moves in old save','modern-combat','move-names',"['moves','legacy','learned']","['moves','learned']"],
 ['Move rename overwrites held items','modern-combat','move-names',"for(const child of Object.values(node))","if(node.held)node.held=currentName(node.held);for(const child of Object.values(node))"],
 ['Old assists keep stale names','modern-combat','move-names',"node.assist.move=currentName(node.assist.move)","void 0"],
 ['Normal attacks count as coverage','modern-combat','rules',"m.p>0&&m.type!=='Normal'&&!s.types.includes(m.type)","m.p>0&&!s.types.includes(m.type)"],
 ['Attacks that change the user’s stats never appear in the filter','modern-combat','rules','statGroups[m.effect]||m.afterHit','statGroups[m.effect]'],
 ['Incoming lightning follows water that has already drained','storm-orders',game,"thawAndDrain(surface,'Thunder')",'void 0'],
 ['Burning wood never conducts at the next strike','storm-orders',game,"if(surface.burn===1)burnOut(surface,'Thunder')",'void 0'],
 ['A rental cannot break a Normal immunity','strategy','tower',"94:['Shadow Step','Shadow Ball','Hypnosis','Rock Smash']","94:['Shadow Step','Shadow Ball','Hypnosis','Wisp']"],
 ['Trainers can repeatedly cure poison until the time limit','combat-deadlocks','ai','score+=conserve?9*urgency:9','score+=9'],
 ['Charge the player twice on entry','tower','tower','c.coins-=towerFee(c)','c.coins-=2*towerFee(c)'],
 ['Pay a refund on the free attempt','tower','tower','next.n===4&&run.attempt>1','next.n===4'],
 ['Allow settling the same floor twice','tower','tower','entry.cleared===run.n&&',''],
 ['Heal the whole team after every victory','tower','tower','m.condition=v?v.hp/v.max:0','m.condition=1'],
 ['Skip the recovery at floor eight','tower','tower','if(next.n===8)m.condition','if(false)m.condition'],
 ['Recruit a legendary guardian','tower','tower','.filter(m=>available(m.id))',''],
 ['Replace the first partner instead of the chosen one','tower','tower','run.squad[replace]=m','run.squad[0]=m'],
 ['Deploy by shifting the rest of the team','rental-order','tower','team[a]=team[b];team[b]=temp','team.unshift(team.splice(b,1)[0])'],
 ['Lose the outgoing teammate’s unused gear','tower','tower','if(old.held)run.locker.push(old.held)','void 0'],
 ['Focus Sash survives a knockout hit twice','tower',game,"v.held=''\n   log(b,v.name+","void 0\n   log(b,v.name+"],
 ['Allow a starting rental to join the campaign','tower','tower','||!m?.floor||','||!m||'],
 ['Lose shiny status on transfer','tower','tower','createMon(original.id,level,0,original.luminous)','createMon(original.id,level,0,false)'],
 ['Keep the borrowed Tower level','tower','tower','createMon(original.id,level,0,original.luminous)','createMon(original.id,towerLevel,0,original.luminous)'],
 ['Award the money alongside a recruit','tower','tower','c.box.push(m)','c.box.push(m);c.coins+=towerPurse'],
 ['Claim a prize again from a stale copy','tower','tower','!!entry&&!entry.closed&&','!!entry&&'],
 ['Drop a suspended hunt during the rules change','tower','saves','d.home=!d.resume;d.ctx=d.resume?.ctx||null;d.b=d.resume?.b||null','d.home=true;d.ctx=null;d.b=null'],
 ['Healing removes the recovery turn','move-timing',game,'if(ailment(s))delete v.status[s]',"if(ailment(s)||s==='recharge')delete v.status[s]"],
 ['Switching bypasses recharge','move-timing',game,"u.status.recharge?'Recharge before switching.'","false?'Recharge before switching.'"],
 ['Charge the user on both sides of a saved Hyper Beam','move-timing',game,'delay:50,recharge:false','delay:50,recharge:true'],
 ['Recharging incorrectly grants Alert','move-timing',game,'if(disabled)u.status.alert=1','u.status.alert=1'],
 ['A recharging rival is still an immediate threat','move-timing','planning','if(!u.hp||missedTurn(u))return result','if(!u.hp)return result'],
 ['Skip uses a wait discount','move-timing',game,'u.at+=speedDelay(b,u)\n delete u.status.recharge','u.at+=speedDelay(b,u,true)\n delete u.status.recharge'],
 ['AI ignores its exposed turn','move-timing','strategy','if(m.recharge)bonus-=recoveryRisk','if(false)bonus-=recoveryRisk'],
 ['Party reverts to natural movement gates','traversal','traversal','return m.moves.includes(name)||getLearn(m).includes(name)','return species[m.id].mode===gate'],
 ['Only equipped field moves qualify','traversal','traversal','return m.moves.includes(name)||getLearn(m).includes(name)','return m.moves.includes(name)'],
 ['Snare removes every movement option in snow','move-timing',game,'return u.status.snare&&cost<=naturalSteps(u)?1:cost','return cost'],
 ['Spending an expedition ball to resolve a practice stalemate','move-timing','ai',"b.mode!=='Skirmish'||!v.wild","!v.wild"],
 ['Solar Beam still charges in sunlight','move-timing','rules',"weather==='Sun'?sunlitBeam:solar","solar"],
 ['A hidden canopy still writes depth','visibility','sightline','if(hidden===0)mat.visible=alpha>0','if(hidden===0)mat.visible=true'],
 ['Leave a translucent tree at partial obstruction','visibility','sightline','o.tree?Number(cover>(o.target ? .025 : .12)):cover','cover'],
 ['Carry the last run frame into other clips','assets','model-motion','if(g.stride>0)for','if(false)for'],
 ['Remove an intentional lunge along with the offset','assets','model-motion','if(frozen)for','if(true)for'],
 ['Extend a queued self effect after loading an old save','move-timing',game,'const immediate=!m.delay&&charge?.at==null','const immediate=!m.delay'],
 ['Transform replaces the owner’s HP','transform','transform','u.transformed=v.id','u.transformed=v.id;u.hp=v.hp'],
 ['Transform copies equipment bonuses','transform','transform','characteristics(v,u.held)','characteristics(v,v.held)'],
 ['Transform wears off on a timer','transform','transform','delete u.copy\n u.original=','u.copy=2\n u.original='],
 ['Recall leaves the borrowed form in the ball','transform',game,'revert(u)\n clearStats(u)','clearStats(u)'],
 ['Copied models show the owner’s mesh','transform','forms','mon.original?mon.transformed:mon.id','mon.original?mon.id:mon.id'],
 ['Struggle loses its recoil','transform',game,"if(m.effect==='struggle')harm(b,u,Math.ceil(u.max/4),'Recoil')","if(false)harm(b,u,1,'Recoil')"]
]
const chosen=selection(tests.length),baselines=new Set(),results=[]
function run(name,fault){
 const args=['--test','--test-reporter=tap']
 const env={...process.env}
 if(fault){
  args.push('--import',shim)
  env.BATTLE_FAULT=JSON.stringify(fault)
 }
 const child=spawnSync(process.execPath,[...args,name],{encoding:'utf8',windowsHide:true,env})
 if(child.error)throw child.error
 return {ok:child.status===0,log:child.stdout+'\n'+child.stderr}
}
for(const i of chosen){
 const [title,suite,...fault]=tests[i],name='tests/'+suite+'.test.js'
 if(!baselines.has(suite)){
  const original=run(name)
  if(!original.ok||!/^ok \d+ - /m.test(original.log))throw Error('Fix the unmodified test first — '+name+'\n'+original.log)
  baselines.add(suite)
 }
 const {ok,log}=run(name,fault)
 const fail=log.match(/^not ok [0-9]+ - (.+)$/m)?.[1]
 const state=!log.includes('BATTLE_FAULT_LOADED')?'setup error':ok?'survived':fail&&log.includes('ERR_ASSERTION')?'caught':'check manually'
 if(state!=='caught')writeFileSync(new URL('fault-'+i+'.txt',dir),log)
 console.log(i,state,title,'·',fail||'')
 results.push({i,title,name,state,fail})
}
const single=chosen.length===1
writeFileSync(new URL(single?'case-'+chosen[0]+'.json':'results.json',dir),JSON.stringify(results,null,2)+'\n')
const detected=results.filter(row=>row.state==='caught').length
console.log(detected,'of',chosen.length,'faults detected by',baselines.size,'test files.')
if(detected!==chosen.length)process.exitCode=1
