// Only additions and earlier unlocks. Keep the authored learn levels of
// existing moves, even when a new option arrives between two of them.
// Each roster entry uses its original form. No type-wide catch-all grants.
const lessons=new Map()
function teach(level,name,ids){
 for(const id of ids){
  if(!lessons.has(id))lessons.set(id,[])
  lessons.get(id).push([name,level])
 }
}

// Strong commitments unlock as alternatives. Keep existing four-move
// loadouts, saved battles and Tower rentals intact.
teach(8,'Skull Bash',[1,7,8,9,29,56,57,104,111,118])
teach(9,'Sky Attack',[21,83,84,146])
teach(12,'Giga Impact',[28,31,34,59,68,76,78,112,115,127,128,130,142,143,149])
teach(12,'Blast Burn',[6,151])

// Physical and special setups. Give each family a reason to play differently.
teach(2,'Growl',[1,2,3,4,5,6,21,22,25,26,29,30,31,35,36,50,51,52,53,77,78,79,80,84,85,86,87,104,105,115,131,133,134,135,136])
teach(3,'Tail Whip',[7,8,9,19,20,25,26,29,30,31,37,38,52,54,55,77,78,104,105,111,112,113,115,118,119,128,133,134,135,136])
teach(6,'Calm Mind',[35,36,38,39,40,54,55,63,64,65,79,80,96,97,103,113,122,124,133,134,135,136,150,151])
teach(5,'Agility',[15,16,17,18,21,22,25,26,27,28,41,42,48,49,50,51,52,53,58,59,77,78,83,84,85,98,99,100,101,107,116,117,118,119,121,123,135,137,142,144,145,146,147,148,149])
teach(6,'Swords Dance',[1,2,3,4,5,6,15,20,27,28,43,44,45,46,47,50,51,69,70,71,72,73,78,83,84,85,98,99,102,103,104,105,106,107,108,111,112,114,118,119,123,127,141])
teach(8,'Nasty Plot',[25,26,37,38,39,40,41,42,52,53,54,55,65,80,92,93,94,96,97,122,124,150,151])
teach(3,'Metal Sound',[81,82,100,101,125,135,140,141,145,151])
teach(4,'Fake Tears',[25,26,35,36,38,39,40,52,53,124,133,134,135,136])
teach(5,'Bulk Up',[56,57,62,66,67,68,106,107,125,127,150,151])
teach(6,'Amnesia',[1,2,3,27,28,32,33,34,35,36,39,40,54,55,60,61,62,79,80,98,99,108,114,143,150])
teach(3,'Growth',[1,2,3,43,44,45,46,47,69,70,71,103,114])
teach(8,'Dragon Dance',[4,5,6,95,116,117,130,131,142,147,148,149,151])

// Contemporary attacks. Some change the matchup and the next turn at once.
teach(5,'Trailblaze',[1,2,3,23,24,25,26,39,40,43,44,45,52,53,54,55,69,70,71,85,96,97,107,113,123,125,128,133,134,135,136,143,150,151])
teach(5,'Chilling Water',[7,8,9,35,36,39,40,52,53,54,55,60,61,62,72,73,79,80,86,87,90,91,113,116,117,130,131,134,143,147,148,149,150,151])
teach(5,'Breaking Swipe',[4,5,6,24,95,112,147,148,149,151])
teach(4,'Snarl',[23,24,37,38,52,53,58,59,151])
teach(8,'Mystical Fire',[6,35,36,37,38,77,78,122,136,146])
teach(3,'Pounce',[48,49,69,70,71,72,73,85,123,151])
teach(6,'Bulldoze',[3,6,9,23,24,27,28,31,34,50,51,56,57,59,60,61,62,66,67,68,74,75,76,79,80,95,103,104,105,106,107,108,111,112,115,127,128,130,131,142,143,149])
teach(8,'Skitter Smack',[23,24,48,49,53,73,92,93,94,123])
teach(4,'Mud Shot',[7,8,9,23,24,27,28,31,34,50,51,54,55,60,61,62,72,73,74,75,76,79,80,88,89,90,91,98,99,111,112,118,119,138,139,140,141])
teach(5,'Icy Wind',[7,8,9,31,34,35,36,39,40,60,61,62,72,73,79,80,86,87,90,91,98,99,116,117,118,119,120,121,124,128,130,131,134,137,138,139,140,141,144,147,148,149])
teach(4,'Low Sweep',[54,55,56,57,61,62,66,67,68,96,97,106,107,125,126])
teach(6,'Lunge',[48,49,69,70,71,84,85,89,106,123])
teach(5,'Acid Spray',[1,2,3,23,24,43,44,45,48,49,69,70,71,72,73,88,89,92,93,94,109,110,126])
teach(4,'Electroweb',[10,11,12,25,26,81,82,100,101,125,135,137])
teach(4,'Flame Charge',[4,5,6,37,38,58,59,77,78,126,136,146])
teach(5,'Steel Wing',[6,16,17,18,21,22,41,42,83,84,85,123,142,144,145,146,149])
teach(9,'Play Rough',[25,26,35,36,39,40,52,53,58,59,77,78,87])
teach(5,'Night Slash',[27,51,56,83,98,123,141])
teach(7,'Air Slash',[6,12,16,17,18,41,42,49,83,123,144,146,149])
teach(9,'Dragon Claw',[4,5,6,142,149,151])
teach(8,'Dazzling Gleam',[35,36,39,40,43,44,45,63,64,65,72,73,92,93,94,96,97,113,120,121,122,151])
teach(10,'Flash Cannon',[9,81,82,95,116,117,120,121,151])
teach(10,'Aura Sphere',[7,8,9,106,107,150,151])
teach(7,'Seed Bomb',[1,2,3,23,24,43,44,45,52,53,56,57,69,70,71,102,103,114,143])
teach(4,'Water Pulse',[7,8,9,29,30,31,32,33,34,52,53,54,55,60,61,62,72,73,79,80,86,87,90,91,98,99,113,115,116,117,118,119,120,121,124,130,131,134,138,139,140,141,147,148,149])
teach(9,'Dark Pulse',[9,23,24,37,38,39,40,52,53,89,92,93,94,109,110,130,150,151])
teach(8,'Bug Buzz',[12,48,49,123])
teach(9,'Power Gem',[52,53,55,120,121,150,151])
teach(10,'Energy Ball',[1,2,3,12,37,38,39,40,43,44,45,47,48,49,63,64,65,69,70,71,92,93,94,102,103,114,122,124,150,151])
teach(5,'Draining Kiss',[12,25,26,35,36,39,40,96,97,124])
teach(10,'Heat Wave',[4,5,6,37,38,41,42,58,59,77,78,83,110,126,136,142,145,146,149])
teach(8,'Psychic Fangs',[23,24,58,59,142,151])
teach(5,'Rock Smash',[1,2,3,4,5,6,7,8,9,15,19,20,27,28,29,30,31,32,33,34,46,47,56,57,61,62,66,67,68,74,75,76,80,89,94,95,98,99,104,105,106,107,108,111,112,115,123,125,126,127,128,130,138,139,140,141,142,143,149])
teach(9,'Ancient Power',[4,50,98,102,104,114,131,138,139,140,141,142,144,145,146])
teach(4,'Disarming Voice',[25,26,35,36,39,40,113,131,151])
teach(6,'Life Dew',[7,35,36,90,113,131,150,151])

// Reuse existing moves for compatible species. Moving one earlier never
// delays its previous unlock, including a move retained across evolution.
teach(6,'Thunderbolt',[35,94,131,151])
teach(6,'Fire Punch',[39,56,66,143])
teach(5,'Dig',[46])
teach(7,'Sludge Bomb',[47,102,103,114])
teach(6,'Ice Beam',[7,8,9,60,79,80,116,117,120,121,134])
teach(6,'Ice Punch',[57,61,62,68])
teach(7,'Shadow Ball',[64,65,124,135])
teach(5,'Low Kick',[77,84,85])
teach(6,'X-Scissor',[98])
teach(7,'Rock Slide',[106])
teach(6,'Iron Tail',[4,26])
teach(7,'Psychic',[36])
teach(7,'Thunder Punch',[67,122,126,149])
teach(8,'Solar Beam',[78,146])
teach(4,'Peck',[118,119])
teach(5,'Bite',[136,142])
teach(5,'Absorb',[140])

// Slots numbered from one. Former starters remain selectable at level one.
// The River lesson keeps its five required actions in the original slots.
const defaults={
 3:{1:'Solar Beam',3:'Acid Spray'},4:{3:'Flame Charge'},5:{2:'Breaking Swipe'},7:{4:'Chilling Water'},
 10:{2:'Electroweb'},15:{2:'X-Scissor',3:'Rock Smash'},16:{3:'Quick Attack'},17:{4:'Steel Wing'},
 18:{1:'Air Slash',4:'Gust'},19:{4:'Tail Whip'},20:{2:'Quick Attack',4:'Rock Smash'},
 23:{1:'Poison Sting',3:'Snarl'},24:{1:'Acid Spray',2:'Breaking Swipe'},26:{1:'Trailblaze'},
 27:{3:'Night Slash',4:'Metal Claw'},28:{3:'Mud Shot'},29:{1:'Poison Sting',3:'Growl'},30:{1:'Water Pulse'},
 31:{1:'Water Pulse',2:'Rock Smash',3:'Mud Shot'},32:{1:'Poison Sting',2:'Water Pulse'},33:{3:'Amnesia'},
 34:{2:'Mud Shot',3:'Horn Attack'},35:{2:'Chilling Water',3:'Disarming Voice'},
 36:{1:'Dazzling Gleam',2:'Life Dew',3:'Calm Mind'},37:{2:'Sunny Day'},39:{2:'Disarming Voice'},
 40:{1:'Dazzling Gleam'},41:{2:'Absorb',3:'Air Slash'},42:{1:'Bite',4:'Air Slash'},43:{2:'Growth',4:'Acid'},
 45:{2:'Sludge Bomb'},48:{2:'Sleep Powder',4:'Pounce'},49:{3:'Acid Spray'},50:{3:'Rock Slide',4:'Mud Shot'},
 51:{1:'Night Slash'},52:{2:'Snarl',3:'Bite'},53:{3:'Fake Tears'},54:{4:'Low Sweep'},55:{1:'Water Pulse'},
 56:{2:'Low Sweep',4:'Night Slash'},57:{2:'Ice Punch',3:'Bulk Up'},61:{2:'Ice Punch'},
 62:{1:'Bulk Up',3:'Rock Smash'},63:{2:'Calm Mind',4:'Dazzling Gleam'},64:{4:'Calm Mind'},65:{2:'Recover'},
 66:{2:'Low Sweep',3:'Bulk Up'},67:{3:'Bulk Up',4:'Thunder Punch'},68:{2:'Rock Smash',3:'Ice Punch'},
 69:{3:'Acid'},71:{3:'Sleep Powder'},72:{4:'Mud Shot'},73:{3:'Acid Spray'},
 74:{2:'Rock Smash',3:'Mud Shot',4:'Harden'},75:{1:'Mud Shot',2:'Rock Smash',3:'Rock Tomb'},
 76:{3:'Rock Smash',4:'Rock Slide'},78:{3:'Mystical Fire'},79:{4:'Amnesia'},80:{3:'Ice Beam',4:'Water Gun'},
 81:{3:'Flash Cannon',4:'Metal Sound'},82:{3:'Flash Cannon'},83:{1:'Air Slash',3:'Peck'},84:{3:'Low Kick'},
 85:{4:'Quick Attack'},86:{2:'Icy Wind'},87:{1:'Icy Wind',4:'Water Gun'},88:{1:'Sludge Bomb',4:'Mud Shot'},
 89:{1:'Acid Spray',3:'Rock Smash'},90:{4:'Life Dew'},91:{1:'Ice Beam',3:'Water Gun'},
 92:{2:'Hypnosis',3:'Acid Spray'},93:{1:'Shadow Ball',2:'Nasty Plot',3:'Acid Spray'},94:{4:'Thunderbolt'},
 95:{1:'Breaking Swipe',4:'Rock Smash'},96:{2:'Psybeam',4:'Low Sweep'},97:{2:'Psychic',4:'Low Sweep'},
 99:{2:'Rock Smash'},100:{2:'Swift'},101:{3:'Electroweb'},102:{2:'Hypnosis'},103:{2:'Seed Bomb',3:'Psychic'},
 104:{1:'Iron Tail',2:'Growl'},105:{4:'Rock Smash'},106:{1:'Rock Smash',4:'Low Sweep'},
 109:{1:'Thunderbolt',3:'Acid Spray'},110:{1:'Dark Pulse',2:'Sludge Bomb',3:'Heat Wave'},
 111:{3:'Bulldoze',4:'Mud Shot'},112:{1:'Earthquake',4:'Horn Attack'},113:{4:'Disarming Voice'},
 114:{3:'Sleep Powder'},115:{1:'Fire Punch'},117:{3:'Dragon Dance'},118:{2:'Peck'},121:{4:'Water Gun'},
 122:{1:'Calm Mind',3:'Dazzling Gleam'},123:{3:'Night Slash',4:'X-Scissor'},124:{3:'Fake Tears'},
 125:{2:'Low Sweep'},127:{1:'Rock Smash',2:'X-Scissor',3:'Bulk Up'},128:{1:'Horn Attack'},
 131:{3:'Ice Beam',4:'Disarming Voice'},134:{3:'Chilling Water'},135:{3:'Trailblaze'},136:{1:'Flame Charge'},
 138:{1:'Water Pulse',4:'Bite'},139:{3:'Ancient Power'},140:{4:'Absorb'},141:{1:'Night Slash',4:'Slash'},
 145:{4:'Drill Peck'},147:{1:'Dragon Breath',3:'Agility'},
 148:{1:'Dragon Breath',2:'Water Pulse',3:'Thunder Wave'},149:{2:'Dragon Dance',4:'Dragon Claw'},
 150:{2:'Calm Mind'},151:{3:'Life Dew',4:'Thunderbolt'}
}
export function expandedLearnset(id,learn,levels){
 const byName=new Map(learn.map((k,i)=>[k,levels[i]]))
 for(const [name,level] of lessons.get(id)||[])byName.set(name,Math.min(byName.get(name)??level,level))
 const starter=learn.slice(0,4).map((name,i)=>defaults[id]?.[i+1]||name)
 for(const name of starter)byName.delete(name)
 const next=[...byName].sort((a,b)=>a[1]-b[1])
 return {learn:starter.concat(next.map(x=>x[0])),levels:starter.map(()=>1).concat(next.map(x=>x[1]))}
}
