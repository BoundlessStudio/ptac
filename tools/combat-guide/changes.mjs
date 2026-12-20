// Alternatives describe a battlefield purpose. The Pokémon page determines
// actual availability, including moves retained through evolution.
const roles={
 slow:['Reduce Speed','Icy Wind','Low Sweep','Mud Shot','String Shot','Bubble Beam'],
 shell:['Raise defenses','Reflect','Light Screen','Harden','Withdraw','Bulk Up'],
 power:['Raise attacking stats','Swords Dance','Nasty Plot','Growth','Helping Hand'],
 cleanse:['Recover and clear ailments','Soft-Boiled','Rest'],
 haste:['Raise Speed','Agility','Tailwind','Trailblaze'],
 stun:['Flinch interrupts a turn. Paralysis reduces Speed','Bite','Thunder Wave','Glare'],
 sleep:['Put a target to sleep','Sleep Powder','Sing','Hypnosis','Spore'],
 drain:['Recover HP while attacking','Mega Drain','Absorb','Leech Life','Draining Kiss'],
 interrupt:['Interrupt a charge','Air Slash','Feint','Slash','Peck','Dark Pulse'],
 poison:['Poison a foe or leave a cloud','Poison Sting','Toxic','Sludge Bomb'],
 summon:['Generic summons retired. Infestation traps a foe. Will-O-Wisp burns it','Infestation','Will-O-Wisp'],
 marked:['Lower Defense or Sp. Def','Tail Whip','Crunch','Acid Spray','Fake Tears','Metal Sound'],
 veil:['Stay safe for a turn','Protect','Detect','Substitute'],
 burn:['Burn at close range','Fire Fang','Fire Punch'],
 chain:['Jump between targets','Tri Attack','Thunderbolt'],
 mist:['Reduce incoming damage','Reflect','Light Screen','Substitute'],
 sacrifice:['Trade HP for damage','Submission'],
 energy:['Recover EP with End Turn or a switch. A reserve recovers in its Poké Ball'],
 regen:['Restore HP over time','Aqua Ring','Ingrain'],
 dash:['Leap into striking distance','Quick Attack','Flame Charge','Giga Impact','Jump Kick','Dragon Rush','Shadow Sneak','Fly','Trailblaze'],
 push:['Push the target','Tackle','Dragon Tail','Roar','Gust','Whirlwind','Horn Attack','Water Gun'],
 ignite:['Ignite the ground','Fire Blast','Fire Spin'],
 pull:['Draw targets toward you','Vine Whip','Whirlpool','Power Whip','Cyclone'],
 snare:['Restrict movement','Grass Knot','Sand Tomb','Bind','Infestation','Wrap','Rock Slide'],
 wall:['Build cover','Rock Wall','Vine Wall'],
 break:['Break loose cover','Brick Break','Psychic Fangs','Iron Tail','Earthquake','Aura Sphere','Solar Beam','Hyper Beam'],
 throw:['Toss a foe behind you','Circle Throw','Seismic Toss'],
 cloud:['Leave a poison cloud','Sludge Wave','Sludge Bomb'],
 pit:['Lower the ground','Fault line'],
 weather:['Stir up a sandstorm','Sandstorm'],
 swap:['Trade places','Transpose'],
 warp:['Cross a gap','Teleport','Dig','Splash']
}
const specific={
 Wisp:['Deal Ghost damage. Will-O-Wisp inflicts a burn instead','Shadow Ball','Shadow Sneak'],
 Starfall:['Strike an area after a delay','Future Sight'],
 Shockwave:['The Fighting attack pushed foes. Shock Wave is a separate Electric attack','Dragon Tail','Whirlwind','Tackle'],
 Vault:['Leap into melee when compatible. There is no universal dash','Quick Attack','Flame Charge','Giga Impact','Jump Kick','Fly','Waterfall'],
 'Falling sun':['Set the ground on fire','Fire Blast']
}

export function revisions(before,plan,current,roster){
 return [...plan.removed,...plan.consolidated].sort((a,b)=>a.localeCompare(b,'en')).map(name=>{
  const old=before.moves[name]
  const users=roster.filter(s=>before.kits[s.id-1].learn.includes(name))
  const defaults=['Deal '+old.type+' damage',...current.filter(m=>m.p>0&&m.type===old.type&&m.known).map(m=>m.name)]
  const [note,...keys]=specific[name]||roles[old.effect]||defaults
  const matches=keys.map(key=>({key,count:users.filter(s=>s.learn.some(x=>x.name===key)).length}))
   .sort((a,b)=>b.count-a.count)
  // Surface compatible choices first. Never attach an old name as an alias.
  const options=matches.filter(m=>m.count||specific[name]).slice(0,3)
  return {name,note,users:users.length,group:plan.removed.includes(name)?'Retired':'Consolidated',options}
 })
}
