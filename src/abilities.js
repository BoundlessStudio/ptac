// One real ability per original form. Rolls for contact and recovery are
// represented by deterministic requirements so a preview is reproducible.
const traits={
 Overgrow:[[1,2,3],'Grass attacks deal 40% more damage at half HP or less.'],
 Blaze:[[4,5,6],'Fire attacks deal 40% more damage at half HP or less.'],
 Torrent:[[7,8,9],'Water attacks deal 40% more damage at half HP or less.'],
 'Shield Dust':[[10,13,49],'Stops the extra ailments and stat drops from damaging attacks.'],
 'Shed Skin':[[11,14,147,148],'Clears one ailment at the start of every third turn.'],
 'Tinted Lens':[[12,48],'Resisted attacks deal 50% more damage. Immunities still apply.'],
 Swarm:[[15,123],'Bug attacks deal 40% more damage at half HP or less.'],
 'Keen Eye':[[16,17,18,21,22,83],'Keeps full move range in snow and sandstorms.'],
 'Run Away':[[19,20,84,85,133],'Gains two steps below half HP.'],
 Intimidate:[[23,24,58,59,128,130],'Nearby foes deal 13% less physical damage while beside you.'],
 Static:[[25,26,100,101,125],'Can paralyze a physical attacker beside you for two turns.'],
 'Sand Veil':[[27,28,50,51],'Ignores sand damage and takes 20% less move damage in sandstorms.'],
 'Poison Point':[[29,30,31,32,33,34,117],'Can poison a physical attacker beside you for two turns.'],
 'Magic Guard':[[35,36,63,64,65],'Avoids damage from lava, flames, weather, ailments and Submission recoil. Doesn’t block direct hits.'],
 'Flash Fire':[[37,38,77,78,136],'Blocks Fire moves. Getting hit by one boosts your Fire attacks by 50% until you switch.'],
 'Friend Guard':[[39],'Teammates beside you take 20% less damage from attacks.'],
 Competitive:[[40],'An opponent lowering a stat raises Sp. Atk by two stages.'],
 'Inner Focus':[[41,42,115],'Immune to flinching and Intimidate.'],
 Chlorophyll:[[43,44,45,69,70,71,102,103,114],'Speed rises 35% in sunlight. Charge times stay fixed.'],
 'Dry Skin':[[46,47,124],'Water moves heal ¼ of max HP. Fire hits 25% harder. Each turn, rain heals ⅛ of max HP and sun costs ⅛.'],
 Technician:[[52,53],'Attacks with 15 power or less deal 30% more damage.'],
 'Swift Swim':[[54,55,60,61,62,116,118,119,129,138,139,140,141],'Speed rises 35% in rain. Charge times stay fixed.'],
 'Vital Spirit':[[56,57],'Can’t fall asleep or use Rest.'],
 Guts:[[66,67,68],'Physical damage +25% while affected by an ailment.'],
 'Clear Body':[[72,73],'Opponents cannot lower this Pokémon’s stats.'],
 Sturdy:[[74,75,76,81,82,95],'At full HP, survive a knockout hit from a move with 1 HP.'],
 Regenerator:[[79,80],'Recovers one third of max HP when recalled into a Poké Ball.'],
 'Thick Fat':[[86,87,143],'Fire and Ice attacks deal half damage.'],
 'Poison Touch':[[88,89],'Your physical hits can poison Pokémon beside you for two turns.'],
 'Shell Armor':[[90,91],'Blocks flank and rear attack bonuses.'],
 Levitate:[[92,93,109,110],'Immune to Ground attacks unless grounded. Floats over hazards.'],
 'Cursed Body':[[94],'When a Pokémon beside you hits you with a physical move, it can’t use that move next turn.'],
 Insomnia:[[96,97],'Can’t fall asleep or use Rest.'],
 'Hyper Cutter':[[98,99,127],'Opponents cannot lower Attack.'],
 'Lightning Rod':[[104,105,111,112],'Block Electric moves and gain one Sp. Atk stage when hit.'],
 Limber:[[106,132],'Can’t be paralyzed.'],
 'Iron Fist':[[107],'Punching moves deal 20% more damage.'],
 'Own Tempo':[[108],'Immune to confusion and Intimidate.'],
 'Natural Cure':[[113,120,121],'Recalling clears ailments.'],
 Filter:[[122],'Super effective attacks deal 25% less damage.'],
 'Flame Body':[[126],'Can burn a physical attacker beside you for two turns.'],
 'Water Absorb':[[131,134],'Water moves restore ¼ max HP instead of dealing damage.'],
 'Volt Absorb':[[135],'Electric moves restore ¼ max HP instead of dealing damage.'],
 Analytic:[[137],'Deal 20% more damage to a target that’s taken more turns than you.'],
 Pressure:[[142,144,145,146,150],'Foes beside you regain 1 less EP when they wait or recover energy at the start of a turn.'],
 Multiscale:[[149],'At full HP, halves damage from attacks.'],
 Synchronize:[[151],'If a foe burns, poisons or paralyzes you, it can get the same ailment.']
}
export const passives=Object.fromEntries(Object.entries(traits).map(([k,[,description]])=>[k,description]))
export const abilityOf=[]
for(const [name,[members]] of Object.entries(traits)){
 for(const id of members)abilityOf[id]=name
}
export function blocksType(v,m){
 const a=v.passive
 if(m.type==='Ground'&&a==='Levitate'&&!v.status?.grounded||
    m.type==='Electric'&&(a==='Lightning Rod'||a==='Volt Absorb')||
    m.type==='Water'&&(a==='Water Absorb'||a==='Dry Skin')||
    m.type==='Fire'&&a==='Flash Fire')return a
}
export function contactStatus(passive){
 return ({Static:'paralysis','Poison Point':'poison','Flame Body':'burn'})[passive]
}
export const ignoreIntimidate=v=>v.passive==='Inner Focus'||v.passive==='Own Tempo'
export function empowers(a,m,mult,v){
 const k=a.passive
 if(k==='Tinted Lens'&&mult<1)return 1.5
 if(k==='Technician'&&m.p<=15)return 1.3
 if(k==='Iron Fist'&&m.name.endsWith(' Punch'))return 1.2
 if(k==='Analytic'&&v.turns>a.turns)return 1.2
 if(k==='Flash Fire'&&a.flash&&m.type==='Fire')return 1.5
 return 1
}
export function dampens(v,m,mult){
 const k=v.passive
 if(k==='Thick Fat'&&(m.type==='Fire'||m.type==='Ice'))return .5
 if(k==='Dry Skin'&&m.type==='Fire')return 1.25
 if(k==='Multiscale'&&v.hp===v.max)return .5
 if(k==='Filter'&&mult>1)return .75
 return 1
}
