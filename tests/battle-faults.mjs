// Try deliberate, isolated bugs in the battle rules. A bug only counts as
// detected if the original test passed and the changed rule causes a failed
// assertion. A broken import or a drifted line is a setup failure.
import {spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {classify,complete} from './contract/mutations.mjs'
import {selection} from './battle-coverage.mjs'
const shim=new URL('./battle-fault-loader.mjs',import.meta.url).href
const dir=new URL('../.work/battle-faults/',import.meta.url)
mkdirSync(dir,{recursive:true})
const stats='combat-stats',changes='battle-stats',game='combat',intent='stat-followups',tweak='battle-coverage',outcome='aim-order'
const tests=[
 ['A boost doubles attack',stats,changes,'(2+n)/2','(2+2*n)/2'],
 ['A drop halves defense',stats,changes,'2/(2-n)','2/(2-2*n)'],
 ['Speed ignores reductions',stats,changes,"scale(stageOf(v,'speed'))","scale(Math.max(0,stageOf(v,'speed')))"],
 ['Double Speed',stats,changes,"scale(stageOf(v,'speed'))","scale(2*stageOf(v,'speed'))"],
 ['Opposites no longer cancel',stats,changes,'stageOf(v,stat)+(up?amount:-amount)','up?amount:-amount'],
 ['Boosts can stack beyond +6',stats,changes,'Math.min(stageLimit,Math.max','Math.min(7,Math.max'],
 ['Calm Mind raises physical defense',stats,changes,"calmMind:['spAttackUp','spDefenseUp']","calmMind:['spAttackUp','defenseUp']"],
 ['User buffs expire at end of turn',stats,game,'function tickStatus(u,b){','function tickStatus(u,b){clearStats(u);'],
 ['Switches leave buffs active',stats,game,'clearStats(u)','void 0'],
 ['Boosts granted after a miss',stats,game,'if(drained&&m.afterHit','if(m.afterHit'],
 ['Speed increases walking range',stats,game,'u.status.snare||u.status.bind?1:naturalSteps(u)',"u.status.snare||u.status.bind?1:naturalSteps(u)+(stageOf(u,'speed')>0?2:0)"],
 ['Special hits use physical attack',stats,game,"battleStat(u,special?'spAttack':'attack')","battleStat(u,'attack')"],
 ['Special hits use physical defense',stats,game,"battleStat(v,special?'spDefense':'defense')","battleStat(v,'defense')"],
 ['Physical hits ignore defense drops',stats,game,"battleStat(v,special?'spDefense':'defense')","special?battleStat(v,'spDefense'):v.defense"],
 ['Status prevents Alert','turn-recovery',game,'u.status.alert=1','void 0'],
 ['Alert fails on sleep','turn-recovery',game,"v.status.alert&&(s==='sleep'||s==='flinch')","v.status.alert&&s==='flinch'"],
 ['A launched charge retains the expired shield in its projection','charged-stats',game,'tickStatus(caster)\n return caster','return caster'],
 ['A charged move fires one tick early','charged-stats',game,'i,at:b.time+m.delay,full','i,at:b.time+m.delay-1,full'],
 ['Type items always activate',tweak,game,'if(gearBoost)factor*=1.15','factor*=1.15'],
 ['Unpayable move in stat example',intent,'stat-preview','if(m.category===category||m.p<=0||m.delay||m.recharge||!affordable(u,m))','if(m.category===category||m.p<=0||m.delay||m.recharge)'],
 ['Defense drop boosts wrong category',intent,'assists',"defenseDown:'Physical'","defenseDown:'Special'"],
 ['Ignore incoming Sitrus remedy',intent,'teamwork','return after\n}',"return projectImpact({...b,units:b.units.map(x=>x.held==='Sitrus Berry'?{...x,held:''}:x)},u,m,t)\n}"],
 ['Wrong KO after battle item',outcome,'orders',"result.push(hit.ko?'KO'","result.push(hit.damage>=u.hp?'KO'"],
 ['Show the pre-attack barrier',outcome,'orders','layerLabel(field)','layerLabel(b)'],
 ['Keep contested banner after KO',outcome,'orders','bannerState(field)','bannerState(b)'],
 ['A projected hit removes its charge target immediately',outcome,game,'if(move.delay)return\n const caster=active(b),turn={}','if(false)return\n const caster=active(b),turn={}'],
 ['Accept old save formats','saves','saves','d.version!==saveTag.version||',''],
 ['Accept incompatible campaigns','saves','saves','d.journey!==saveTag.journey||',''],
 ['Heal a revived reserve only on the field','kanto-health','kanto/care','(!v.deployed&&!v.treated)','!v.deployed'],
 ['Give a free League revive','kanto-league','kanto/league','useMedicine(c.league.squad[index],c.league.pack,name)','useMedicine(c.league.squad[index],{...c.league.pack},name)'],
 ['Normal attacks count as coverage','modern-combat','rules',"m.p>0&&m.type!=='Normal'&&!s.types.includes(m.type)","m.p>0&&!s.types.includes(m.type)"],
 ['Attacks that change the user’s stats never appear in the filter','modern-combat','rules','statGroups[m.effect]||m.afterHit','statGroups[m.effect]'],
 ['Incoming lightning follows water that has already drained','storm-orders',game,"thawAndDrain(surface,'Thunder')",'void 0'],
 ['Burning wood never conducts at the next strike','storm-orders',game,"if(surface.burn===1)burnOut(surface,'Thunder')",'void 0'],
 ['A rental cannot break a Normal immunity','strategy','tower',"94:['Shadow Sneak','Shadow Ball','Hypnosis','Thunderbolt']","94:['Shadow Sneak','Shadow Ball','Hypnosis','Confuse Ray']"],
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
 ['Drop the suspended battle under a practice field','saves','saves','if(!validSave(d))return null','if(!validSave(d))return null;delete d.resume'],
 ['Healing removes the recovery turn','move-timing',game,'if(ailment(key)){',"if(ailment(key)||key==='recharge'){"],
 ['Switching bypasses recharge','move-timing',game,"u.status.recharge?'Recharge before switching.'","false?'Recharge before switching.'"],
 ['Misclassify Hyper Beam in the move list','move-timing','rules',"'Hyper Beam','Giga Impact','Blast Burn'","'Giga Impact','Blast Burn'"],
 ['Recharging incorrectly grants Alert','move-timing',game,'if(disabled)u.status.alert=1','u.status.alert=1'],
 ['A recharging rival is still an immediate threat','move-timing','planning','if(!u.hp||missedTurn(u))return result','if(!u.hp)return result'],
 ['Skip uses a wait discount','move-timing',game,'u.at+=speedDelay(b,u)\n delete u.status.recharge','u.at+=speedDelay(b,u,true)\n delete u.status.recharge'],
 ['AI ignores its exposed turn','move-timing','strategy','if(m.recharge)bonus-=recoveryRisk','if(false)bonus-=recoveryRisk'],
 ['Party reverts to natural movement gates','traversal','traversal','if(s.learn.includes(technique))return true','if(s.mode===gate)return true'],
 ['Only equipped field moves qualify','traversal','traversal','if(s.learn.includes(technique))return true','if(m.moves.includes(technique))return true'],
 ['Snare removes every movement option in snow','move-timing',game,'return u.status.snare&&cost<=naturalSteps(u)?1:cost','return cost'],
 ['Spending an expedition ball to resolve a practice stalemate','move-timing','ai',"b.mode!=='Skirmish'||!v.wild","!v.wild"],
 ['Solar Beam still charges in sunlight','move-timing','rules',"weather==='Sun'?sunlitBeam:solar","solar"],
 ['A hidden canopy still writes depth','visibility','sightline','if(hidden===0)mat.visible=alpha>0','if(hidden===0)mat.visible=true'],
 ['Leave a translucent tree at partial obstruction','visibility','sightline','o.tree?Number(cover>(o.target ? .025 : .12)):cover','cover'],
 ['Carry the last run frame into other clips','assets','model-motion','if(g.stride>0)for','if(false)for'],
 ['Remove an intentional lunge along with the offset','assets','model-motion','if(frozen)for','if(true)for'],
 ['Pay twice after a stale tournament win','journey','challenges','||run.title!==c.arenas+1',''],
 ['Transform replaces the owner’s HP','transform','transform','u.transformed=v.id','u.transformed=v.id;u.hp=v.hp'],
 ['Transform copies equipment bonuses','transform','transform','characteristics(v,u.held)','characteristics(v,v.held)'],
 ['Transform wears off on a timer','transform','transform','u.original=characteristics(u,u.held)','u.copy=2\n u.original=characteristics(u,u.held)'],
 ['Recall leaves the borrowed form in the ball','transform',game,'revert(u)\n  clearStats(u)','clearStats(u)'],
 ['Copied models show the owner’s mesh','transform','forms','mon.original?mon.transformed:mon.id','mon.original?mon.id:mon.id'],
 ['Struggle loses its recoil','transform',game,"if(m.effect==='struggle')harm(b,u,Math.ceil(u.max/4),'Recoil')","if(false)harm(b,u,1,'Recoil')"],
 ['Evolving Paras forgets its earned Dig technique','traversal','traversal','!!m.legacy?.includes(technique)','false'],
 ['PC field guides are ignored','traversal','traversal','||c.box.find(m=>canTraverse(m,gate))',''],
 ['Blackouts take a fifth of the wallet','journey','campaign','Math.floor(c.coins/10)','Math.floor(c.coins/5)'],
 ['A second organization can reach the highest rank','journey','kanto/rewards','c.commitment===org?40:39','40'],
 ['First championship incorrectly pays twice','kanto-league','kanto/league','r.coins=1200','r.coins=2400'],
 ['League entrants can reorder fainted slots','kanto-league','kanto/league','fit(m)?[i]:[]','[i]'],
 ['Leader assistance begins before the mentor request','kanto-mentors','kanto/progress',"q.support&&complete(c,'mentor'+q.support.mentor)","q.support"],
 ['A wild Pokémon skips its first two turns','first-outing','ai','if(u.wild&&(b.tutorial===',`if(u.wild&&u.turns<=2)return {i:u.i,dir:u.dir}; if(u.wild&&(b.tutorial===`],
 ['Oak lets the trainer earn a skipped catch twice','kanto-trips','campaign','c.skipped=c.skipped.filter(n=>n!==q.n)','c.skipped=c.skipped'],
 ['A practice throw promises a permanent partner','kanto-trips','campaign','if(!ctx||ctx.replay||!contract(c,ctx))','if(!ctx||!contract(c,ctx))'],
 ['The move list recommends a stronger hit on Oak’s marked wild Pokémon','guidance','move-reading',"!e.catchTarget||e.m.name==='False Swipe'",'true'],
 ['The PC tip suggests a fainted counter','kanto-counters','kanto/counters','m.condition===0||m.level<front[0]','m.level<front[0]'],
 ['Oak never lends the missing reserve','kanto-trips','campaign','Math.max(0,3-c.order.length)','0'],
 ['A borrowed slot is dropped on resume','kanto-trips','saves','b.playerCount!==team.length||players.length!==team.length','players.length!==team.length'],
 ['An imported hunt can impersonate a return trip','kanto-trips','campaign','h.routeCatch!==undefined||',''],
 ['A free return trip consumes campaign money','kanto-trips','campaign','c.skipped=c.skipped.filter(n=>n!==q.n)','c.coins--;c.skipped=c.skipped.filter(n=>n!==q.n)'],
 ['A failed catch still gets registered as complete','kanto-trips','campaign',"else r.text='Oak still has practice supplies.","else if(c.skipped.splice(0))r.text='Oak still has practice supplies."],
 ['A return trip grants a second copy','kanto-trips','campaign','c.skipped=c.skipped.filter(n=>n!==q.n)','keepCatches(c,b,q,r);c.skipped=c.skipped.filter(n=>n!==q.n)'],
 ['The recommended counter is weak to the opposing lead','kanto-counters','kanto/counters','if(v.danger)return','if(false)return'],
 ['The League awards the title before the rival fight','kanto-league','kanto/league','if(run.n<5)','if(run.n<4)'],
 ['A visit to a new place can skip its first puzzle','kanto-puzzles','kanto/travel',"puzzle:fieldPuzzle(c,p)","puzzle:''"],
 ['Victory Road overlooks a fainted reserve','kanto-counters','kanto/counters','m.condition===0||m.level<foe.level-6)return\n','m.level<foe.level-6)return\n'],
 ['A full PC reports one free slot','capacity','capacity','collectionLimit-c.box.length','collectionLimit-c.box.length+1'],
 ['A final empty slot lets two catches through','capacity','capacity','b.captured.length>=b.catchLimit','b.captured.length>b.catchLimit'],
 ['A pending choice awards a raw level five Pokémon','kanto-refinements','kanto/rewards','present(c,id,missionAt(c,q))','present(c,id,q)'],
 ['A borrowed ball becomes sellable after Run','kanto-refinements','campaign',"if(q.emergency)bag['Poké Ball']=0","if(false)bag['Poké Ball']=0"],
 ['The meadow allows either target','kanto-refinements','capacity','v.uid===b.mark&&!b.captured.length','!b.captured.length'],
 ['Oak checks PC size for the early wild formation','first-outing','campaign','firstOuting=c=>','firstOuting=c=>c.box.length<4&&'],
 ['PC release ignores shiny protection','kanto-collection','storage','if(m.luminous)return','if(false)return'],
 ['The tracking receiver never activates','kanto-milestones','trails','found||receiver(c)?trailGoal','found?trailGoal'],
 ['The outer shoals become a snow field','sea-routes','boards',"kind=!prop&&height<=tide?'water':'sand'","kind='snow'"],
 ['Advise the lead vulnerable to quadruple damage from all opposing leads','matchups','matchups','scores.slice(0,limit).every(s=>s.back?.mult>=4)','false'],
 ['Mistake one safe matchup for an answer to the whole team','kanto-counters','kanto/counters','const gaps=front.filter(foe=>','const gaps=front.filter(foe=>false&&'],
 ['Drop the fourfold warning from a Gym debrief','kanto-counters','kanto/counters','if(!exposed)return tip','if(true)return tip'],
 ['Defenders are locked out of their own loading gate','gate-opening','formation-rules',"(anchor.i===b.goal&&b.objective!=='block')","anchor.i===b.goal"],
 ['Route 1 spawns both meadow choices','kanto-wild-lessons','kanto/progress','if(q.tracks)out.enemy=[q.tracks.includes(c.grassPick??c.meadowPick)?(c.grassPick??c.meadowPick):q.tracks[0]]','if(q.tracks)out.enemy=[...q.tracks]'],
 ['A berry holds Pidgey even after damage','kanto-wild-lessons','combat',"b.tutorial==='catch'&&u.hp===u.max&&b.bag","b.tutorial==='catch'&&b.bag"],
 ['The second catch silently stands still','kanto-wild-lessons','ai',"return catchLesson(b,u)","return b.tutorial==='catch2'?{i:u.i,dir:u.dir}:catchLesson(b,u)"],
 ['A companion suppresses every approach','kanto-wild-ai','ai','if(detour&&!u.moved','if(detour&&!u.moved&&(!roaming||!instinct.companions.length)'],
 ['A lethal hit loses to retreat','kanto-wild-ai','ai','if(decisive){','if(decisive&&instinct.retreat)continue; if(decisive){'],
 ['Spearow cannot aim at a safe empty tile','kanto-wild-ai','ai','aimTiles.set(m,wildAims(b,m,other))','aimTiles.set(m,other.map(v=>where(b,v)))'],
 ['The wild planner wakes a sleeping victim','kanto-wild-instincts','ai','if(!allied&&v.status.sleep&&power>0','if(false&&power>0'],
 ['The pack ignores a recent capture','kanto-wild-instincts','strategy','const missing=roaming&&','const missing=false&&'],
 ['All instincts inherit a ward','kanto-wild-instincts','strategy',"const ward=style==='parent'?","const ward=true?"],
 ['Cautious Pokémon can retreat forever','kanto-wild-instincts','strategy','const retreat=!past?.fled&&!stale&&','const retreat='],
 ['Relaxed wild groups cannot use weather','kanto-wild-instincts','ai','const weatherMoves=smart||b.gym&&!easy||roaming','const weatherMoves=smart||b.gym&&!easy'],
 ['A wall can cut the last route','kanto-wild-instincts','kanto/wild-tactics','export function openAfterWall(b,t){','export function openAfterWall(b,t){return true;'],
 ['A species announces every available move together','kanto-move-practice','kanto/move-practice','level-previous.level<3','level-previous.level<0'],
 ['Jolteon advice ignores super effective alternatives','kanto-counters','kanto/counters','else if(back?.mult>1)advice=','else if(false)advice='],
 ['The other lead can punish Oak’s recommendation','kanto-counters','kanto/counters','else if(danger)advice=','else if(false)advice='],
 ['A missing Ground counter for Jolteon','kanto-counters','kanto/counters',"foe.id===135?[[88,'r14','Mud Shot'],","foe.id===135?["],
 ['Every lead can punish a promoted reserve','matchups','matchups','if(!best||best.exposed||leads.includes','if(!best||leads.includes'],
 ['Prefer the widest attack even against three dangerous leads','matchups','matchups','return top?.exposed?ranked.find(o=>o.safe)||top:top','return top'],
 ['Healing incorrectly highlights Special Attack','kanto-move-stats','move-guide','const damageStat=m=>m.p>0&&!fixedDamage(m)?', 'const damageStat=m=>m.p<0?"spAttack":m.p>0&&!fixedDamage(m)?'],
 ['Trainers leave beginners without a route after losing','kanto-coaching','kanto/counters',"if(q&&b.mode==='Story'&&b.place===q.place","if(false&&b.mode==='Story'&&b.place===q.place"],
 ['The Cinnabar weather lesson is saved for the Leader','kanto-coaching','move-reminder','q.gymId??q.rematch??q.coach','q.gymId??q.rematch'],
 ['Remove the weather tip when a beginner has no swimmer','kanto-coaching','matchup-ui','if(option.id===54&&gym===6)','if(false)'],
 ['Earthquake hits the caster again','kanto-earthquake',game,"m.name==='Earthquake'&&(v===u","false&&(v===u"],
 ['Earthquake also protects every ally','kanto-earthquake',game,"m.name==='Earthquake'&&(v===u","m.name==='Earthquake'&&(v.side===u.side"],
 ['The damage preview ignores the Earthquake exception','kanto-earthquake',game,"if(quakeUser(u,m,v))return","if(false)return"],
 ['Mark all read sweeps in a message that arrived after opening','kanto-alerts','community/contacts','filter(v=>shown.has(v.key))','filter(()=>true)'],
 ['Multiple conditions show the wrong party slot','kanto-alerts','kanto/alerts',"const name=(index+1)","const name=(index)"],
 ['A fainted partner is incorrectly offered Full Restore','kanto-alerts','kanto/alerts','Revive for fainted Pokémon','Full Restore for fainted Pokémon'],
 ['Outnumbered trainers get no help at the Pokémon Tower','kanto-reinforce','kanto/counters','foes.length>c.order.length&&foes.length>=3','false&&foes.length>=3'],
 ['A gym guide only recommends ground cover to a team without it','kanto-reinforce','kanto/gym-ui','if(i===2)return focus?', 'if(i===2)return false?'],
 ['A full collection is offered a new trail after a defeat','kanto-reinforce','kanto/counters','if(!candidates.length&&freeSpaces(c))','if(!candidates.length)'],
 ["No reserve passed to a move-less outgoing row","switch-preview","matchup-ui","cell(out,partner)","cell(out)"],
 ["Incoming row loses its attacker","switch-preview","matchup-ui","cell(back,v,true)","cell(back,true)"],
 ["Incoming weaknesses colored as strengths","switch-preview","matchup-ui","cell(back,v,true)","cell(back,v)"],
 ["An acknowledgment blocks later tracking","gear-stories","community/contacts","v.outgoing||accepted(v)||","v.outgoing||!!v.reply||accepted(v)||"],
 ["Following a call keeps an obsolete destination","gear-stories","community/contacts","c.focus=v.mission\n  delete c.destination","c.focus=v.mission"],
 ["Two caseworkers can both deliver the same assignment","gear-stories","community/contacts","invitationIndex(b,q.key,c)!==-1","false"],
 ["On arrival the residents vanish","habitat-details","kanto/world-ui","const rows=habitatRoster(c,p,here)","const rows=here?[]:habitatRoster(c,p,here)"],
 ["Locked habitats appear a Badge early","habitat-details","kanto/world-ui","lock:wildRequirement(c,id)","lock:''"],
 ["The field reports a wild Paras as a summon","battle-signals","field-cues","if(!v?.npc||v.side)return","if(v?.wild)return {title:'Summoned'};if(!v?.npc||v.side)return"],
 ["Sleep is dropped on breakout","battle-signals","action-motion","if(ev.asleep)return {pose:'doze'","if(false)return {pose:'doze'"],
 ["The Auto Catch display ignores earlier throws","battle-signals","catch-feedback","throwLimit-(app.autoThrows?.get(target.uid)||0)","throwLimit"],
 ["A special attack requests a contact animation","action-poses","action-motion","if(m?.category==='Physical'&&!ranged","if(m?.category==='Special'||m?.category==='Physical'&&!ranged"],
 ["The wild planner ignores disabling allies","kanto-field-risk","kanto/wild-risk","if(hit.added.some","if(false&&hit.added.some"],
 ["Burn is left running on water entry in the forecast","kanto-field-risk","kanto/wild-risk","||risk.wet&&u.status.burn",""],
 ["Weather cues stop appearing for legendary birds","kanto-habitat-sense","kanto/wild-sense","export function weatherResponse(u,weather){","export function weatherResponse(u,weather){return false;"],
 ["Rest costs only one turn","identity-actions","combat","v.status.sleep=3","v.status.sleep=2"],
 ["Rest restores just half of missing health","identity-actions","combat","return {power:v.hp-v.max,mult:1}","return {power:Math.ceil((v.hp-v.max)/2),mult:1}"],
 ["Wish arrives one tick early","identity-actions","combat","at:b.time+50,hp:Math.ceil(u.max/2)","at:b.time+49,hp:Math.ceil(u.max/2)"],
 ["Helping Hand works on two attacks","identity-actions","combat","delete u.status.help","u.status.help=1"],
 ["Helping Hand does not empower the partner","identity-actions","combat","if(u.status.help){factor*=1.5","if(u.status.help){factor*=1"],
 ["Protect and Detect can be chained","identity-actions","combat","if(e==='protect')u.protectWait=2","if(e==='protect')u.protectWait=1"],
 ["Substitute does not pay HP","identity-actions","combat","harm(b,v,hp,'Substitute')","harm(b,v,0,'Substitute')"],
 ["Substitute has half its normal health","identity-actions","combat","v.decoy=hp","v.decoy=Math.ceil(hp/2)"],
 ["Pursuit deals twice the intended damage","identity-actions","combat","hit:Math.max(1,Math.ceil(lost/2))","hit:Math.max(1,lost)"],
 ["A trapped Pokémon can escape using Baton Pass","identity-actions","combat","u.status.bind?'Trapped.","u.status.bind&&!pivot?'Trapped."],
 ["A damaging pivot passes stat stages","identity-actions","combat","plan,m.effect==='baton')","plan,true)"],
 ["Baton Pass forgets boosts","identity-actions","combat","if(pass&&u.stages)","if(false)"],
 ["Natural Cure forgets to clear conditions","identity-actions","combat","if(u.passive==='Natural Cure')cleanse","if(false)cleanse"],
 ["A seed restores nobody’s HP","identity-actions","combat","if(lost&&source?.hp&&!source.reserve)","if(false)"],
 ["Rest cannot clear an ailment at full HP","identity-actions","combat","if(m.effect==='rest'&&u.hp===u.max&&!sick(u))","if(m.effect==='rest'&&u.hp===u.max)"],
 ["Flash Fire never primes","identity-actions","combat","else if(ability==='Flash Fire')v.flash=true","else if(ability==='Flash Fire')v.flash=false"],
 ["Paralysis barely changes Speed","identity-actions","battle-stats","if(v.status?.paralysis)rate*=.5","if(v.status?.paralysis)rate*=.95"],
 ["Levitate ignores grounding","identity-actions","abilities","a==='Levitate'&&!v.status?.grounded","a==='Levitate'"],
 ["The imported card ignores the packet version","community","community/codec","requireRule(bytes[0]===2","requireRule(true"],
 ["The reader ignores the inner challenge version","community","community/codec","requireRule(version===2","requireRule(true"],
 ["Volt Switch has no movement role","identity-actions","field-moves","['Volt Switch','Electric','Special',18,3,2,'pivot']","['Volt Switch','Electric','Special',18,3,2,'']"],
 ["A generic summon reappears","identity-catalog","field-moves","['Infestation','Bug','Special'","['Colony','Bug','Special'"],
 ["Seismic Toss lies about its type multiplier","identity-actions","combat","return fixedDamage(m)&&mult?1:mult","return mult"],
 ["Toss advertises a nonexistent Attack bonus","kanto-move-stats","move-guide","const damageStat=m=>m.p>0&&!fixedDamage(m)?","const damageStat=m=>m.p>0?"],
 ["A forbidden move claims it needs negative EP","identity-actions","opponent","const reason=actionRestriction(b,u,m)","const reason=''"],
 ["Impossibly inherited moves pass import","saves","saves","return m.legacy.every(k=>allowed.has(k))","return true"],
 ["A healthy retained move is rejected","saves","saves","return m.legacy.every(k=>allowed.has(k))","return false"],
 ['Full Restore clears persistent reductions','stage-healing',game,'function cleanse(v,b,reason){','function cleanse(v,b,reason){clearStats(v);'],
 ['Haze misses its user','stage-reset',game,'if(resetStages(b,v,m.name))','if(v!==u&&resetStages(b,v,m.name))'],
 ['Clear Smog resets the user','stage-reset',game,'return resetStages(b,v,m.name)','return resetStages(b,u,m.name)'],
 ['An old timer becomes stage magnitude','stage-save','saves','!b.end)changeStat(u,key)','!b.end)changeStat(u,key,u.status[key])'],
 ['A loaded reduction bypasses the lower cap','stage-save','saves','num(n,-stageLimit,stageLimit)','num(n,-7,stageLimit)'],
 ['A knockout leaves persistent boosts','stage-save',game,'revert(v);clearStats(v);delete v.status.recharge;cancelCharge','revert(v);delete v.status.recharge;cancelCharge'],
 ['AI ignores the cost of removing allied boosts','stage-ai','battle-intent','-strength(partners,foes)',''],
 ['AI switches out a wall of stat boosts','stage-ai','ai','if(ownSetup<=-2','if(ownSetup<=6'],
 ['Setup blocks all switch choices against an immunity','stage-ai','ai','!canUseBoost&&output(u)===0','ownSetup<=0&&output(u)===0'],
 ['Last pair spends all its EP on Hypnosis','stage-ai','ai','if(drawnOut&&!indirect&&allies.length===1','if(false&&!indirect&&allies.length===1'],
 ['Acid Spray lowers only one stage','stage-impact','field-moves',"'Amnesia','Acid Spray'","'Amnesia'"],
 ['Flail loses part of its missing-HP bonus','flail-history',game,'1+1.5*(1-u.hp/u.max)','1+1.125*(1-u.hp/u.max)'],
 ['Flail has only 11 base power','flail-history','field-moves',"['Flail','Normal','Physical',12,1,1]","['Flail','Normal','Physical',11,1,1]"],
 ["Equal capture roll succeeds","combat-boundaries","combat","roll(b)*100<captureOdds","roll(b)*100<=captureOdds"],
 ["Capture preview consumes a draw","combat-boundaries","combat","export function captureOdds(b,u,v,m){","export function captureOdds(b,u,v,m){roll(b);"],
 ["Throw button shows one extra percent","combat-boundaries","tactical-ui","'Throw · '+p?.rows[0]?.chance","'Throw · '+(p?.rows[0]?.chance+1)"],
 ["Catch chance refuses to fall below six percent","combat-boundaries","combat","clamp(Math.round(points),5,99)","clamp(Math.round(points),6,99)"],
 ["Timer Ball stops improving one round early","combat-boundaries","balls","Math.min(50,(b.round-5)*5)","Math.min(45,(b.round-5)*5)"],
 ["Capture accepts two bonuses for ailment plus speed loss","combat-boundaries","combat","(ailment?16:0)+bonus+","(ailment?16:0)+(v.status.sleep?16:0)+bonus+"],
 ["Quick Ball bonus lasts a second round","combat-boundaries","balls","b.round===1?42:0","b.round<=2?42:0"],
 ["Friendly aura protects at the wrong rate","combat-boundaries","combat","factor*=.8;defenseFactor*=.8;notes?.push('Friend Guard","factor*=.75;defenseFactor*=.75;notes?.push('Friend Guard"],
 ["Wet electric bonus is missing","combat-boundaries","combat","factor*=1.15;notes?.push('Wet","factor*=1;notes?.push('Wet"],
 ["Attack from below exceeds the two-level cap","combat-boundaries","combat","clamp(origin.h-dest.h,-2,3)","clamp(origin.h-dest.h,-3,3)"],
 ["Melee crosses a three-level cliff","combat-boundaries","combat","Math.abs(p.h-t.h)>2","Math.abs(p.h-t.h)>3"],
 ["Friendship needs one extra point","combat-boundaries","combat","w.bond>=35&&u.bond>=35","w.bond>=36&&u.bond>=36"],
 ["Choice Scarf gives only a 40 percent boost","combat-boundaries","roster","h==='Choice Scarf'?1.5:1","h==='Choice Scarf'?1.4:1"],
 ["Eviolite also boosts fully evolved partners","combat-boundaries","roster","h==='Eviolite'&&s.evolutions.length>0","h==='Eviolite'"],
 ["Metronome stacks a third boost","combat-boundaries","combat","Math.min(.4,.2*u.repeat.count)","Math.min(.6,.2*u.repeat.count)"],
 ["Blaze ignores exactly half HP","combat-boundaries","combat","if(u.hp<=u.max/2&&({Blaze","if(u.hp<u.max/2&&({Blaze"],
 ["Focus Sash protects after taking a hit","combat-boundaries","combat","m.name==='False Swipe'?m.name:v.hp!==v.max?'':","m.name==='False Swipe'?m.name:v.hp<v.max-1?'':"],
 ["Confirmation hides the count of endangered allies","combat-boundaries","tactical-ui","const confirmRisk=friendlyCount?","const confirmRisk=false?"],
 ["Threat to teammates disappears from the preview","combat-boundaries","planning","if(friendly)risks.push(v.uid)","if(friendly&&v===u)risks.push(v.uid)"],
 ["Recalled partner takes an extra tick to rest","combat-boundaries","combat","export const restTicks=24","export const restTicks=25"],
 ["Recall retains a defense stage","combat-boundaries","combat","clearStats(u)","u.stages={defense:1}"],
 ['Oak suggests a knockout instead of a catch','oak-touch','kanto/oak','return hit?.delta<0&&-hit.delta<v.hp&&!read.risks.length&&!read.objectiveRisk','return hit?.delta<0'],
 ['Relay begins at full EP','oak-touch',game,'lead.energy=Math.max(1,lead.cap-2)','lead.energy=lead.cap'],
 ['A single lesson opens Community League','community-access','community/access','worldOpen(c)&&opening.every(k=>complete(c,k))','opening.some(k=>complete(c,k))'],
 ['An anonymous save can start a challenge','community-access','community/access','communityOpen=c=>hasTrainer(c)&&','communityOpen=c=>!!c?.order?.length&&'],
 ['Fatal contact still promises another turn','combat-boundaries','tactical-ui','if(risk&&risk.tick<finalTick(b)-b.time)','if(false)'],
 ['Survival drops a pending Wish','combat-boundaries',game,'forecastClock(copy,b.time+tick)','copy.time=b.time+tick'],
 ['Too early practice throw at equal HP','move-timing','ai','v.hp>2*left*allies.length','v.hp>=2*left*allies.length'],
 ['A practice throw ignores a partner saving EP','move-timing','ai','const attacks=actions(a,b).filter(m=>m.p>0)','const attacks=actions(a,b).filter(m=>m.p>0&&m.c<=a.energy)'],
 ['Pidgey gets an extra point of catch chance','combat-boundaries',game,'const speciesPoints=v=>22*species[v.id].catchRate/255','const speciesPoints=v=>(v.id===16?23:22)*species[v.id].catchRate/255'],
 ['Fractional sight comparison blocks Hyper Beam on a tie','terrain-effects',game,'(p.h*10+(p.prop?26:0))*n>eye*(n-k)+target*k','p.h+(p.prop?2.6:0)>(src.h+(skyborn(u)?3:1.6))*(1-a)+(t.h+1)*a'],
 ['Hyper Beam ignores the top of taller vines','terrain-effects',game,'(p.h*10+(p.prop?26:0))*n','(p.h*10+(p.prop?12:0))*n'],
 ["A lightning KO disappears from the projected turn","terrain-effects","combat","else if(copy.weather==='Thunder')strike(copy,lightningArea(copy,true))","else if(false)strike(copy,lightningArea(copy,true))"],
 ["An exact tie delays Wish until after the storm","terrain-effects","combat","forecastClock(copy,weatherAt)","forecastClock(copy,weatherAt-1)"],
 ["Storm Call reveals an uncommitted roll","terrain-effects","combat","field.seed!==b.seed)field.lightning=null","field.seed!==b.seed)field.lightning=field.lightning"],
 ["Sandstorm deals one less HP in forecast and execution","terrain-effects","combat","harm(b,u,4,'Sandstorm')","harm(b,u,3,'Sandstorm')"],
 ["Oak asks to promote a teammate already in the lead","kanto-counters","kanto/counters","party.slice(0,b.fieldLimit||1).includes(m)?'Keep '","party[0]===m?'Keep '"],
 ["The last defender with coverage wastes a stronger shot","banner-coverage","ai","if(soleCounterTargets.includes(v)&&power>0)","if(false)"],
 ["A teammate with coverage is treated as helpless","banner-coverage","ai","other.filter(v=>!allies.some(a=>a!==u&&actions(a,b).some(k=>k.p>0&&effectiveness(k,v)))):[]","other.filter(v=>!allies.some(a=>a!==u&&actions(a,b).some(k=>k.p>0&&k.c<=a.energy&&effectiveness(k,v)))):[]"],
 ["A half point undercounts the Route 1 Pidgey throw","wild-capture","combat","const healthPoints=(v,hp)=>62*(v.max-hp)/v.max","const healthPoints=(v,hp)=>62*(1-hp/v.max)"],
 ["A free spawn steals a marked defender tile","terrain-editor","combat","t.i!==b.goal&&!reserved?.includes(t.i)","t.i!==b.goal"],
 ["Deployment follows a hidden banner on a defeat map","terrain-editor","combat","}else delete b.goal","}"],
 ["Workshop rejects two open starts after changing objectives","terrain-editor","workshop","const goal=needsMark(objective)?map.goal:undefined","const goal=map.goal"],
 ["Defenders wait forever after pushing a challenger off the banner","banner-coverage","ai","flag?.opposed&&(flag.held||u.side&&other.length===1)&&allies.some","flag?.held&&flag.opposed&&allies.some"]
]
const chosen=selection(tests.length),baselines=new Set(),results=[]
const assertions=readFileSync(new URL('./contract/2.1/faults.tsv',import.meta.url),'utf8')
 .trimEnd().split(/\r?\n/).map(line=>line.split('\t'))
assert.deepEqual(assertions.shift(),['index','fault','test','file','assertion','detail'])
assert.equal(assertions.length,tests.length,'Every fault needs a recorded failing assertion')
assert.deepEqual(assertions.map(([key,label])=>[key,label]),tests.map(([label],i)=>[String(i),label]))
const sources=new Map()
for(const [index,,test,file,expression,detail,...extra] of assertions){
 assert.ok(test&&expression?.startsWith('assert.')&&detail&&!extra.length,'Incomplete detector '+index)
 assert.match(file,/^[\w-]+(?:\.test\.js|\.mjs)$/)
 if(!sources.has(file)){
  const url=new URL(file,import.meta.url)
  sources.set(file,{url:url.href,lines:readFileSync(url,'utf8').split(/\r?\n/)})
 }
}
function run(name,expected,fault){
 const args=['--test','--test-reporter=tap','--test-name-pattern=^'+RegExp.escape(expected)+'$']
 const env={...process.env}
 if(fault){
  args.push('--import',shim)
  env.BATTLE_FAULT=JSON.stringify(fault)
 }
 const child=spawnSync(process.execPath,[...args,name],{encoding:'utf8',windowsHide:true,env,timeout:120000,maxBuffer:8388608})
 return {child,log:child.stdout+'\n'+child.stderr+'\n'+(child.error||'')}
}
for(const i of chosen){
 const [title,suite,...fault]=tests[i],name='tests/'+suite+'.test.js'
 const expected=assertions[i][2],key=name+' '+expected
 if(!baselines.has(key)){
  const original=run(name,expected)
  if(original.child.status!==0||!complete(original.log)||!original.log.includes('ok 1 - '+expected+'\n')||!/^# tests 1$/m.test(original.log))
   throw Error('Fix the unmodified test first — '+name+'\n'+original.log)
  baselines.add(key)
 }
 const {child,log}=run(name,expected,fault)
 const fail=log.match(/^not ok [0-9]+ - (.+)$/m)?.[1]
 const [,,,file,expression,detail]=assertions[i]
 const state=classify(child,expected,detail==='-'?undefined:detail,{...sources.get(file),expression})
 if(state!=='caught')writeFileSync(new URL('fault-'+i+'.txt',dir),log)
 console.log(i,state,title,'·',fail||'')
 results.push({i,title,name,state,fail,expected,file,expression,detail})
}
const single=chosen.length===1
writeFileSync(new URL(single?'case-'+chosen[0]+'.json':'results.json',dir),JSON.stringify(results,null,2)+'\n')
const detected=results.filter(row=>row.state==='caught').length
console.log(detected,'of',chosen.length,'faults detected by',baselines.size,'distinct named tests.')
if(detected!==chosen.length)process.exitCode=1
