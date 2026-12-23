// The Gym adapts to the number of prior Badges, never to the player's lead.
// Each row is a complete, hand-picked 0–6 badge roster. The last slot is the ace.
import {maxLevel} from '../roster.js'
export const caps=[10,15,20,25,30,35,40,45,maxLevel]
export const capFor=c=>caps[c.badges.length]
// The last Badge opens extra training without raising the opposition.
export const encounterCapFor=c=>Math.min(55,capFor(c))
export const levelFor=c=>Math.max(5,encounterCapFor(c)-5)
export const gyms=[
 ['Brock','Rock','Boulder','Rock Tomb','Pewter Gym','Clear',
 'I left a path up each side of the quarry. Take the ridge or break through my guard. Either way, keep a partner close.',[
 [74,95],[74,111,95],[75,111,95],[75,111,140,95],[75,111,139,95],[76,111,138,141,95],[76,112,139,141,95]],[74,50]],
 ['Misty','Water','Cascade','Water Pulse','Cerulean Gym','Rain',
 'Watch both banks. A wet lane can carry an Electric attack right back to my team. What will you do with it?',[
 [118,120],[54,118,120],[54,61,121],[55,61,120,121],[55,61,87,121],[55,62,87,117,121],[55,62,87,117,130,121]],[60,118]],
 ['Lt. Surge','Electric','Thunder','Thunderbolt','Vermilion Gym','Clear',
 'Keep one eye on the turn order. Thunder Wave cuts Speed. Watch how it changes who gets to act first.',[
 [100,25],[100,81,25],[100,81,26],[101,81,25,26],[101,82,125,26],[101,82,125,135,26],[101,82,125,135,25,26]],[81,100]],
 ['Erika','Grass','Rainbow','Energy Ball','Celadon Gym','Clear',
 'A garden needs a little space. Vine Whip can pull your partner out of formation. How will you bring them back together?',[
 [69,43],[69,102,44],[70,114,44],[70,114,102,45],[71,114,103,45],[71,114,47,103,45],[71,114,47,103,12,45]],[43,69]],
 ['Koga','Poison','Soul','Sludge Bomb','Fuchsia Gym','Clear',
 'A patient opponent can win while you stand still. Rotate your partners before the poison wears them down.',[
 [23,109],[41,23,109],[42,24,109],[42,24,88,110],[42,24,89,110],[42,24,49,89,110],[42,24,49,73,89,110]],[41,48]],
 ['Sabrina','Psychic','Marsh','Calm Mind','Saffron Gym','Clear',
 'Imagine the square behind your partner. Now imagine me standing on it. Leave yourself room to move.',[
 [96,63],[96,122,64],[96,122,64],[97,122,49,64],[97,122,80,65],[97,122,49,80,65],[97,122,49,103,80,65]],[96,63]],
 ['Blaine','Fire','Volcano','Flamethrower','Cinnabar Gym','Sun',
 'Here’s a puzzle. The sun makes my Fire moves stronger. Which weather move would give Water the advantage?',[
 [37,58],[77,37,58],[77,58,38],[77,38,126,59],[78,38,126,59],[78,38,126,136,59],[78,38,126,136,58,59]],[37,77]],
 ['Giovanni','Ground','Earth','Earthquake','Viridian Gym','Sandstorm',
 'You broke my operation one link at a time. Here, the ground itself is part of my formation. Find the gap.',[
 [51,53,31,34,112,105]],[28,51,75,111]]
].map(([name,type,badge,tm,venue,weather,line,teams,apprentice],id)=>({id,name,type,badge,tm,venue,weather,line,teams,apprentice,npc:id+4,map:40+id}))
export const crests=gyms.map(g=>g.badge)
export function gymTeam(g,badges,rematch=false){
 const base=g.teams[Math.min(g.teams.length-1,rematch?6:badges)]
 if(!rematch)return base.slice()
 const featured=[142,131,135,103,94,121,6,115][g.id]
 // Surge and Erika can already have their featured partner at six
 // Badges. Bring it forward to lead instead of cloning it in reserve.
 if(base.includes(featured))return [featured,...base.filter(id=>id!==featured)]
 return [...base.slice(0,-1),featured,base.at(-1)].slice(-6)
}
export const rivalFirst=id=>({1:4,4:7,7:1,25:133})[id]||4
// At six Badges the river, ship, Tower and Silph all have the same five.
// Keep Pidgeot first and the starter last. Alternate Rhydon in and out
// while Gyarados (Arcanine for a Blastoise team) changes starting tiles.
export function rivalSlots(stage,badges){
 if(badges<6)return
 if(stage===3)return [0,3,1,2,4] // S.S. Anne
 if(stage===4)return [0,2,3,1,4] // Pokémon Tower
 if(stage===5)return [0,1,3,2,4] // Silph Co.
}
export function rivalTeam(first,stage,badges=8){
 const start=rivalFirst(first)
 if(!stage)return [start]
 if(stage>=6){
  const team=stage===6?[18,112,65,130,59]:[18,65,112,130,103]
  if(stage===7){
   if(start===7)team[3]=59
   if(start===1)team[4]=59
  }
  return [...team,start===133?135:start+2]
 }
 // Pidgey and the counter-starter return at every meeting. Story
 // encounters introduce new partners, while Badges unlock stronger forms.
 const size=Math.min(5,2+Number(stage>=2)+Number(stage>=4&&badges>=1)+Number(badges>=3)+Number(badges>=6))
 // Eevee takes a Thunder Stone after four Badges. Its Pokédex neighbors
 // are alternate evolutions, never intermediate forms.
 const ace=start===133?(badges>=4?135:133):start+(badges>=4?2:badges>=1?1:0)
 const bird=badges>=4?18:badges>=1?17:16
 const psychic=badges>=5?65:badges>=2?64:63
 const fourth=badges>=4?112:111
 const fifth=start===7?(badges>=4?59:58):(badges>=4?130:129)
 const team=[...[bird,psychic,fourth,fifth].slice(0,size-1),ace]
 return rivalSlots(stage,badges)?.map(i=>team[i])||team
}
// Between matches, plan for the next team without seeing the same
// dialogue at the entry desk, in the briefing and on the battlefield.
export const leagueAdvice=[
 'Lorelei · Ice. Check the matchups before you lead. Your supplies need to last all five battles.',
 'Bruno · Fighting. Check your party for lingering status. A Full Restore treats it along with missing HP.',
 'Agatha · Ghost. Bring an attack that can hit Ghost types. Normal and Fighting attacks won’t connect.',
 'Lance · Dragon. Try Ice moves against Dragonite and Electric moves against Gyarados. Leave room for a switch.',
 'Your rival · Mixed team. Last battle! Use any medicine left. Swap two starters to try new angles with the same team.'
]
// The challenger and the defending Champion see different lineups.
// Each speaker calls out the partner they brought to the rematch.
export function titleDefense(n,ace){
 return [
  'Welcome back, Champion. Cloyster has been clearing lanes through my ice. Which side of the pool will you take?',
  'I brought Onix this time. Give it the high ground and you’ll have a long climb ahead of you.',
  'Hypno heard a familiar footstep outside. Do you remember how to wake up a sleeping partner, Champion?',
  'Charizard asked for a place beside my dragons. Have you left enough room for a second pair of wings?',
  'I can still hear Professor Oak cheering when you took the title. '+ace+' and I want to give him another match like that.'
 ][n]
}
const farewells=[
 ['Those tracks in the snow lead straight to Bruno. Warm up before you go in.','I’ll need a bigger ice field next time, Champion. Bruno has been waiting for this.'],
 ['You found your footing. Watch where the shadows fall in Agatha’s room.','Agatha asked how you keep your balance. I think I’ll let you show her.'],
 ['You’ve got a look I haven’t seen in years. Run along. Lance is listening for you.','Heard those wings overhead? Lance knows his turn is next.'],
 ['You’ve beaten the Elite Four. Someone from Pallet Town got here just ahead of you.','Your rival came back for one more shot at your title. The last room is yours, Champion.'],
 ['You did it. You’re the Champion of Kanto!','You held the title, Champion! Next time I’ll be ready for that last turn.']
]
export const leagueFarewell=(index,rematch)=>farewells[index][rematch?1:0]
export const elite=[
 ['Lorelei','Ice',[87,124,131],29,'Snow','See that mist on the ice? One Haze from Dewgong clears every stat change on both teams. I have to time it just right.'],
 ['Bruno','Fighting',[107,106,68],14,'Clear','If a partner is one shove from the ledge, where should the next one stand?'],
 ['Agatha','Ghost',[93,42,24,94],18,'Clear','A sleeping partner can still be saved. Do it before the shadows move in.'],
 ['Lance','Dragon',[130,148,142,149],33,'Clear','There’s no safe back row against wings. You’ll have to make one.'],
 ['Rival','Balanced',[],39,'Clear','I’ve been thinking about our match on Victory Road. What if I’d stood one square to the left? Let’s find out.']
].map(([name,type,enemy,map,weather,line],i)=>({name,type,enemy,map,weather,line,npc:i===4?1:20+i,level:45+2*i}))
