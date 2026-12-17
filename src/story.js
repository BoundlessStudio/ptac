import {stronghold} from './barriers.js'
import {regions,battlefields} from './boards.js'
import {openingFoes} from './catalog.js'

export const cast=[...regions.map(r=>[r.leader,r.town+' Gym Leader']),
 ['Tamsin','River courier'],['Ren','Your rival'],['Oren','Keeper of the weirs'],['Dame Vey','Chancellor of the Crown']]
export const crests=['Seed','Tide','Copper','Lantern','Forge','Frost','Zephyr','Regent']
export const guilds={
 Commons:['HandHeart','The eight towns want a vote over the gates.','A scout joins your rescue missions.'],
 Crown:['Crown','The regency promises grain and safe passage under one law.','Court merchants offer 20% off.'],
 Keepers:['Leaf','The old river guild would return the gates to the wild.','Extra capture supplies on expeditions.']
}
export const storyline=[]
// A newly instant Skyfall could shove several partners into view before
// their first move at the bell. Use the same singles as the other flocks.
// The Gym starts Gyarados to split up the two fast physical attackers.
const flightMoves={142:[0,'Ancient Power'],18:[1,'Fly']}
// Each line is a battle contract. Speakers are indexed into the portrait atlas.
function chapter(title,map,objective,enemy,speaker,line,reply,answer,details={}){
 const n=storyline.length,region=battlefields[map].region
 storyline.push({n,title,map,region,objective,enemy,talk:[[speaker,line],[reply,answer]],level:4+n,...details})
}
chapter('A river in reverse',0,'defeat',openingFoes,8,'You saw it too, didn’t you? The river is carrying the millboats uphill.',9,'A new trainer, four partners and a broken bridge. Let’s see what you can do.',{wild:true})
chapter('Orchard toll',1,'escort',[10,13,21,43],8,'That Chansey brought medicine across the bridge. The tollmen will seize her bag if she goes alone.',0,'My orchards feed both banks. Keep her moving and I’ll show you what’s under the roots.',{traveler:113})
chapter('The sluice key',2,'guard',[23,27,56,52],11,'The mill’s sluice is royal property. Give up the key before the river takes the town.',9,'She sent soldiers to a mill run by children. I’ll take the south bank. Keep the signal lit.',{ally:58,weather:'Rain'})
chapter('The right of water',4,'duel',[69,102,44,2],0,'Every Gym holds a piece of the oldest lock in the world. The Crown wants all eight pieces.',8,'Win Aster’s trial and the council will hear us. I’ve never seen her give someone a second chance.',{gym:true})

chapter('A salt-stained order',5,'rescue',[98,90,54,72],1,'Found this order in a bottle. My seal, my signature. It says to drown my own harbor.',8,'The pilot got out. They’ve still got her Horsea across the bay. If he can bring us the original, we can stop this.',{traveler:116})
chapter('Small things adrift',6,'capture',[86,118,60],10,'That Seel has a tide gauge caught round its neck. If we let it go under, the reef will claim it.',1,'Go easy. The more tired it gets, the easier a catch you’ll have. I can spare a few Great Balls.',{wild:true,supplies:4})
chapter('A ship without a wake',7,'control',[61,120,88,109],9,'See the empty ship? It sailed all night with no crew. The current is pulling it toward the palace.',1,'Raise my colors over the reef. At least the harbor watch will see which way we went.',{weather:'Rain'})
chapter('Trial of the tide',9,'duel',[8,80,117,121],1,'I spent half my life keeping raiders out of our waters. The second gate was built to keep us in.',11,'A captain under oath cannot give you that key. She can, however, lose it in a fair match.',{gym:true,weather:'Rain'})

chapter('Dust in the gears',10,'block',[50,27,74,66],2,'The ore lifts are coming down full of river stones. Half a mile below the desert, something has burst.',8,'They’re headed straight for the winch. If it snaps, the entire workers’ camp goes down with it.',{wild:true})
chapter('The missing shift',11,'rescue',[95,41,75,104],10,'No names on the stone for the last shift. Who pays a widow for a miner who never existed?',2,'That tapping is the miners’ Sandshrew. Free her and bring her back. She can show us where to dig.',{weather:'Sandstorm',traveler:27})
chapter('Under a copper sky',12,'escape',[42,51,111,67],8,'This tunnel is lined with tiles from Greenwake. Someone has been building a river inside the mountain.',9,'Count the tremors. Five more and you won’t make that ledge. Go, I’ll meet you on top.')
chapter('A debt in stone',14,'duel',[75,95,105,112],2,'I sold the Crown the first hundred yards of tunnel to pay my crews. The next mile they took for free.',9,'Tor keeps the debt book on him. Earn his badge and we can find out who ordered the works.',{gym:true})

chapter('The drowned index',15,'sneak',[48,93,49,24],3,'Step where the lights go out. Those sentries report every stranger who comes to read our books.',8,'If anyone asks, we’ve come to borrow a cookbook. Try to stay out of their sight.')
chapter('Names in the rain',16,'survive',[24,88,110,42],3,'There are two accounts of every failed harvest. Here, the rains came late. In the other book, the gates closed early.',10,'My guild wrote both. Give me five turns of the bell and I’ll read out every name.',{weather:'Thunder'})
chapter('The courier’s copy',18,'escort',[94,55,97,89],8,'Eleven years ago they starved a town to make the army march. My mother carried the order. I have her handwriting.',9,'The Chancellor pays well for a copy like that. Better get it past the watch while we still can.',{traveler:54})
chapter('A light kept burning',19,'duel',[71,73,31,94],3,'Your rival was here before dawn. He took the register and left a receipt signed by Dame Vey.',8,'Ren said he was buying provisions. I don’t want to believe this. Let’s get the fourth key first.',{gym:true})

chapter('Orders from home',20,'duel',[59,65,26,18,134],9,'I traded the register for safe passage for my sister’s caravan. They wanted the badge too. I told them you wouldn’t give it up.',8,'You could have asked us, Ren. You knew the people on those pages.',{weather:'Sun'})
chapter('Ash for bread',21,'guard',[126,77,58,136,110],4,'See the bread carts on the ridge? That’s his sister. Vey kept her word and stationed a collector at the other end.',8,'Light the beacon for the bakers. If we lose it they’ll drive straight into the crater.',{ally:22,openingMoves:{77:[1,'Flame Wheel'],136:[1,'Mystical Fire']}})
chapter('The first engine',22,'siege',[82,78,126,76,101],10,'The island furnaces run on river pressure. Every lamp in the capital takes a mouthful from a spring inland.',4,'Break the governor in its bronze housing. Let’s see what the city does with one dark night.',stronghold('Fire'))
chapter('A city of embers',24,'duel',[38,59,78,126,6],4,'At this hour the night shift crosses the lava on lit stones. Tell me, who keeps them safe when we shut it all down?',8,'Show him how we can use the springs together. Then we’ll write the answer into the new charter.',{gym:true,weather:'Clear',setup:'Ninetales can bring out the sun with Sunny Day. It boosts Fire and weakens Water. Change the weather or stop Ninetales first.'})

chapter('The white fleet',25,'block',[87,91,124,62,80],5,'It’s June. Those barges have been frozen there since my wedding, seven years ago.',10,'If the thaw comes all at once they’ll batter the gates open. Hold this line.',{weather:'Snow',wild:true})
chapter('The thaw ledger',26,'control',[82,91,134,139,87],11,'My council froze the fleet to keep the capital dry. Eighty thousand people. What price would you set on their lives?',8,'Our village paid yours in advance. We’re taking the gauge back.',{weather:'Snow'})
chapter('What the ice keeps',27,'rescue',[124,141,87,131,97],9,'I found the Keeper they erased from the records. He’s alive, barely. I can get you through the first gate.',5,'His Seel can find him under the ice. Get her out of the pen and back to me. I’ll answer to the council.',{weather:'Clear',ally:136,traveler:86})
chapter('The unseasonable queen',29,'duel',[124,87,91,131,9],5,'I ordered the fleet frozen. Vey made me a queen for it. I was nineteen and I wanted the dress.',9,'Neve will stand trial in her own town. She asks for one last battle in the crown.',{gym:true,weather:'Snow'})

chapter('The birds fly low',30,'survive',[22,85,142,18,149],6,'Watch the birds. They know before the brass needles do when an island’s about to lose lift.',10,'Every key we’ve taken has bled a little air from these islands. The gates are one machine.',{wild:true,openingMoves:flightMoves})
chapter('A bargain with the wind',31,'escort',[123,85,125,101,142],6,'There’s a manual release on the old mill. Our Dragonair can reach it if you keep the whirring things away.',8,'If we lower the islands to sea level, a generation of children will touch the ground for the first time.',{traveler:148,weather:'Thunder'})
chapter('The seventh bell',32,'sneak',[149,18,65,142,130],11,'The king died three winters ago. His brother Cael inherited a machine nobody knows how to stop.',9,'She told me that, too. The bell records voices. Get past the guards and we’ll hear the king himself.',{openingMoves:flightMoves})
chapter('The feather court',34,'duel',[18,130,123,142,6,149],6,'Hear that? The king is singing. It’s a nursery rhyme about opening the gates in pairs.',10,'A lullaby. Of course. Our first duty was to keep the thing below us asleep.',{gym:true,openingMoves:flightMoves})

chapter('Letters never sent',35,'escape',[31,34,94,68,103],8,'The streets are full of unsent letters. Every family in the palace wrote home three nights ago.',9,'The fault is opening. Head for the lights across the road. I’ll take the postbag.',{weather:'Thunder'})
chapter('A city built on glass',36,'siege',[82,65,137,101,113,143],11,'I thought we could control the Worldheart. I built it a mind from the cells we found in the ice.',10,'You gave a prisoner the keys to its own cell, then frightened it. Cut the signal before the next pulse.',{ally:26,...stronghold('Electric')})
// The final Gym opens with the three evolved starters. Holding Gyarados
// back separates Hyper Beam from Charizard's opening Blast Burn.
chapter('The last regent',38,'duel',[6,9,3,149,130,65],7,'If I give you the seal, there will be no regency tomorrow. All eight towns will be entitled to draw water as they please.',8,'We brought witnesses from every gate. Let them see how a king surrenders his key.',{gym:true})
chapter('The river remembers',39,'boss',[150,65,94],10,'The heart is calling in eight voices at once. Somewhere behind that roar is a single frightened Pokémon.',9,'I owe you a crossing. Keep its attention and I’ll open the locks in pairs. When it falls, let it choose.',{weather:'Thunder',ally:59,edict:'mirror'})

export const prologue=[
 [8,'You made it! Yesterday you were running errands with Pikachu. Today you’ve got the only team on the river that hasn’t fled.'],
 [9,'I’m Ren. Until the river turns around, we might as well race to the headwaters. First one there gets to name the new lake.'],
 [8,'Help me get the medicine to Greenwake. The orchard road is up the hill. You can visit the Centre and change your party in town.']
]
// A decision is permanent for this file. Branches can arrive on different fields.
export const choices={
 2:[0,'The key still bears the royal stamp. Whose name should I put on the receipt?',[
 ['Commons','Give it to the millers.','They grind the grain. They can keep the key.'],
 ['Crown','Honor the royal seal.','The court promises flour in exchange. I’ll hold them to it.'],
 ['Keepers','Ask the river guild to hide it.','Oren knows a dry hollow above the flood line.']]],
 7:[1,'Three boats and six hundred souls waiting on the quay. Who sails first?',[
 ['Keepers','Release the injured sea Pokémon.','They cleared a channel through the reef. A safe way into the mines.'],
 ['Commons','Take the families off the sandbars.','I owe you a pilot at the ore lifts.'],
 ['Crown','Ship the palace grain before it spoils.','The quartermaster owes us an empty wagon and an honest map.']]],
 11:[2,'These accounts could put a hundred crew chiefs in chains. My own mark is on every page.',[
 ['Commons','Read the wages aloud in the square.','My crew gets to hear what I sold them for. That’s fair.'],
 ['Keepers','Preserve the originals at the abbey.','Yara has a shelf with no number for books like these.'],
 ['Crown','Let the court investigate.','Vey sends her archivist to the fen. Watch who she speaks to.']]],
 15:[3,'We have a copy. I can print the names of the dead tonight. The register also lists the living informants.',[
 ['Keepers','Withhold every living name.','The dead deserve a memorial. The living will have to answer to their children.'],
 ['Crown','Let Vey buy time for an evacuation.','Two nights. Then every press in the fen runs.'],
 ['Commons','Put it to a public hearing.','There will be shouting, but every voice gets an hour.']]],
 19:[4,'There’s just enough pressure for the night shift or the public hospital. Or we could open the mountain spring.',[
 ['Crown','Keep the hospital running.','I’ll go out on the stones with a lantern.'],
 ['Commons','Light the crossing for the workers.','We’ll move the patients to the waterfront tonight.'],
 ['Keepers','Undam the mountain spring.','It’ll flood the old cathedral. Ring the bells one last time.']]],
 23:[9,'Vey offered to take me back. One more job. If I refuse, she’ll know where I stand.',[
 ['Commons','Tell the crews what you did.','I’ll start with the bakers. They know how to get a confession out of me.'],
 ['Crown','Take the job and bring us her orders.','I’ll leave the blueprints in the bell tower.'],
 ['Keepers','Walk away and guide the refugees.','I’ll find you again when the children are safe.']]],
 27:[6,'The islands are coming down. Give me a landing site before I pull the release.',[
 ['Keepers','Land beyond the old reef.','We’ll learn to swim. Our birds already know where to fish.'],
 ['Commons','Join the free towns at the delta.','I’ll need the names of your schools. And a great many ladders.'],
 ['Crown','Shelter under the palace aqueduct.','The capital gets a new ward. We get a roof.']]],
 30:[7,'Only one hand can turn the last key. Tell me who should inherit that burden.',[
 ['Commons','Elect a keeper in every town.','Eight signatures for every drought. I hope they learn to write quickly.'],
 ['Crown','Bind the office to a public oath.','Then let my last act as regent be the first act of a servant.'],
 ['Keepers','Remove the gates for good.','We shall build our houses on stilts, as my grandfather did.']]]
}
export const endings={
 Commons:['The parliament of boats','The first assembly meets on the Sunbrook ferry. Nobody agrees on a tax, a chair or a flag. By midnight all eight towns have signed the flood calendar. Tamsin accepts a post carrying the minutes, then hires Ren to carry the replies. On the first market day of summer, a wild Lapras swims straight through the open gates.'],
 Crown:['The empty throne','Cael sets his crown in a glass case by the weir. Every morning the royal engineers chalk the water levels on the palace door. Vey spends the next eleven years dismantling the engines she built. One wet spring, a schoolgirl corrects her arithmetic and saves the orchards. Her name goes in the book beside the king’s.'],
 Keepers:['The wandering shore','It takes a season to draw the last iron tooth from the riverbed. Saltglass moves inland, Greenwake builds higher, and a new marsh appears where the regent ate his breakfast. Oren takes the bells off the gates. Sometimes at dusk they ring from deep in the woods, and Mewtwo crosses the water to listen.']
}
export const ending=c=>Object.keys(guilds).sort((a,b)=>c.bond[b]-c.bond[a]||(c.flags[30]===a?-1:c.flags[30]===b?1:0))[0]
export const bosses={
 frost:[144,'Whiteout','The lake freezes in rings. Articuno calls an ice guard.','Snow',87],
 tide:[144,'Mirror lake','The lake floods, then freezes across two ranks.','Rain',91],
 current:[145,'Live circuit','Zapdos floods the lower ground and calls thunder.','Thunder',82],
 storm:[145,'Upper air','An advancing storm follows the edges of the arena.','Thunder',125],
 flare:[146,'Sun furnace','Moltres burns the grass and shatters cover.','Sun',78],
 ash:[146,'Ashfall','Falling ash opens vents in the earth.','Sandstorm',126],
 seed:[151,'Wild growth','Mew raises vine walls and wakes its forest guard.','Clear',3],
 echo:[151,'Refrain','Mew exchanges light and shadow and conjures a guardian.','Rain',65],
 quake:[150,'Fault line','Mewtwo slams the ground down a tier and draws in ghosts.','Sandstorm',94],
 mirror:[150,'Worldheart','Mewtwo floods the field, then scorches a widening ring.','Thunder',149]
}
// Only one phase of each arena plays in a trial of trust. Describe that
// particular hazard in the briefing and log, especially for two-part arenas.
const guardianHazards={
 frost:['nearby tiles freeze','the outer rings freeze'],
 tide:['nearby ground floods','water freezes'],
 current:['the lowest ground floods','floods reach higher ground'],
 storm:['the outer edge takes damage','the storm moves one tile inward'],
 flare:['nearby cover burns','fire spreads across the outer rings'],
 ash:['the ground sinks and burns','lava vents open in the outer rings'],
 seed:['vines block nearby tiles','vines spread across the outer rings'],
 echo:['the light shifts and Mew refills its energy','Mew shifts the light and refills its energy'],
 quake:['nearby ground sinks','the outer rings sink'],
 mirror:['nearby ground floods','the outer rings burn']
}
export function guardianPhase(edict,late){
 return bosses[edict][1]+(late?'':' returns')+' — '+guardianHazards[edict][late?1:0]+'.'
}
export function guardianPhases(q){
 if(!q.trial?.previous||q.trial.done)return [bosses[q.edict][1]+' · '+bosses[q.edict][2]]
 return ['⅔ HP · '+guardianPhase(q.trial.previous,false),'⅓ HP · '+guardianPhase(q.edict,true)]
}
export const requests=[]
// A district offers five local commissions, one traversal quest and one sanctuary.
function district(lines){
 let region=requests.length/7
 for(const [title,field,objective,enemy,details,gate,edict,traveler,barrier] of lines){
  const n=requests.length
  requests.push({...(barrier?stronghold(barrier):{}),n,title,map:region*5+field,objective,region,traveler,enemy:edict?[bosses[edict][0],...enemy]:enemy,details,gate,edict,
   wild:['defeat','capture'].includes(objective),level:5+region*4+(n%7>=5?4:n%3),supplies:objective==='capture'?3:0})
 }
}
district([
 ['Honey thief',1,'capture',[13,10,11],'A Weedle is carrying a whole hive into the orchard. Bring it back alive.'],
 ['A fine catch',0,'defeat',[129,54,60,118],'Net floats keep going missing. Check the reeds by the waterfall.'],
 ['The drowsy sentry',3,'rescue',[12,16,46,43],'The leaves drifting downstream have little tooth marks. Free Bellsprout and lead it back to the orchard.',null,null,69],
 ['A cup of cold tea',2,'guard',[56,19,52,21],'Keep the kettle lit. Our signal for the next train is a plume of steam.'],
 ['The ferrymen’s wager',4,'duel',[25,1,4,7],'Can the new trainer beat the ferrymen’s best imitation of the bridge squad?'],
 ['Across the millpond',0,'escort',[20,22,24,47],'Ferry a lost Psyduck home before the wheels start turning.','swim',null,54],
 ['Beneath the old oak',3,'boss',[70,12],'An ancient voice counts every leaf that falls in Harebell Wood.',null,'seed']
])
district([
 ['Blue glass',0,'capture',[120,90,72],'A Staryu etched a map into the sand. Keep it safe long enough to read it.'],
 ['The sleeping pier',1,'survive',[116,98,99,80],'Hold the floating market until the tide comes in.'],
 ['Salt tax',4,'siege',[62,61,119,9],'Break the customs seal. Fishers have already paid three times this month.',null,null,null,'Water'],
 ['Pearl divers',2,'rescue',[73,55,91,98],'The divers surfaced without their Staryu. Break the seal on the pearl trap and guide it back to shore.',null,null,120],
 ['Bait and switch',3,'defeat',[129,129,129,130],'Three small ripples and one very large splash.'],
 ['One gull’s treasure',0,'sneak',[22,85,83],'Wing across the strait and slip a ring back into a sleeping gull’s nest.','fly'],
 ['A sea of mirrors',3,'boss',[87,80],'Snow floats upward from the bay. Follow the white feathers.',null,'tide']
])
district([
 ['The long way up',1,'escort',[104,50,51,74],'Clear the lift stairs for a Machop who won’t ride the cable.',null,null,66],
 ['An honest dig',2,'capture',[95,74,75],'A tunneling Onix could reunite two halves of a village.'],
 ['Stone lottery',0,'control',[66,67,57,106],'Claim the survey marker before the next stake rush.'],
 ['Buried bells',3,'defeat',[27,28,111,104,105],'Something underground is ringing the bells on the north face.'],
 ['Quarry games',4,'duel',[68,76,112,107],'Pit your team against the crane operators at the annual quarry fair.'],
 ['The sealed shaft',2,'escape',[42,75,101,82],'Break a way through the fall and beat the dust to the exit.','burrow'],
 ['Lightning rod',3,'boss',[101,82],'The copper weather vane has spun for thirteen days. A flash hangs over it.',null,'current']
])
district([
 ['Moonlit medicine',0,'capture',[35,48,43,46],'A Clefairy follows the old healer’s route at dusk. Bring it to the clinic.'],
 ['Ghost story',1,'defeat',[92,92,93,94],'Hold a lantern over the ink pools and tell us what smiles back.'],
 ['The sealed wing',3,'sneak',[97,65,96,122],'Fetch the master index without waking the librarians.'],
 ['No more candles',4,'guard',[42,89,110,49],'Keep the lantern lit through a night of poison fog.'],
 ['The second witness',2,'rescue',[73,71,24,31],'The bookbinder slipped out the back. Her Meowth is locked in the records room with the only other copy.',null,null,52],
 ['Rooms without doors',3,'control',[94,93,64,97],'Reach the map drawer behind a solid wall.','phase'],
 ['The book that reads',4,'boss',[122,97],'A tiny pink reflection moves from page to page, learning each reader’s face.',null,'echo']
])

district([
 ['Black sand race',0,'escape',[77,78,59,126],'Get the assay samples off the beach before the next eruption.'],
 ['Out of the kiln',1,'capture',[37,58,4,5],'A Vulpix has taken a fancy to the potter’s wheel. Find it a cooler home.'],
 ['The second furnace',2,'siege',[82,101,110,112],'Destroy the pressure valve before it ejects red-hot glass.',null,null,null,'Ice'],
 ['Firebreak',3,'block',[38,136,126,6,78],'Hold the eastern gap while the crews damp down the thatch.'],
 ['Kiln master',4,'duel',[59,105,68,141,126],'Settle the argument between the glassblowers and the forge crews.'],
 ['The glass garden',1,'rescue',[112,110,59,38],'The apprentice climbed out of the garden. Her Vulpix is still behind the obsidian wall. Bring it home.','climb',null,37],
 ['A red dawn',3,'boss',[38,126],'The horizon is burning. A bird the size of the sun nests on the far peak.',null,'flare']
])
district([
 ['The ice ferry',0,'escort',[87,119,91,139],'A Poliwag courier has an ice chart that could save the ferry service.',null,null,60],
 ['Snowblind',1,'survive',[124,131,87,134,139],'Shelter the survey party until a guide reaches the ridge.'],
 ['A fossil stirs',2,'capture',[140,138,139,141],'An ancient life has started ticking in the ice. Bring it to the conservatory.'],
 ['Singing glass',3,'defeat',[122,124,91,87,131],'Follow a strange harmony from deep below the glacier.'],
 ['Trial by sleet',4,'control',[62,91,82,9,87],'Fly the signal from the snow tower before the watch can change.'],
 ['A hollow in the ice',2,'sneak',[131,124,87,80],'Swim under the floe and mark the hidden vents.','swim'],
 ['The long winter',4,'boss',[91,124],'An unseasonable blizzard gathers in the empty council yard.',null,'frost']
])
district([
 ['A leap of faith',0,'rescue',[85,84,18,22,142],'The pilot made it back on one wing. His Pidgey is caught in a sky net below the clouds.',null,null,16],
 ['The spark flock',1,'capture',[125,26,135,81,82],'The windmill is turning backwards. Meet the visitor who turned it.'],
 ['Seven small bells',2,'guard',[65,149,123,85,142],'Protect the casting mold. The bellmaker has only one.'],
 ['The windward side',3,'defeat',[123,127,18,83,115],'A territorial flock is riding the updraft. Disperse it before the landing.'],
 ['Up and under',4,'duel',[6,103,123,142,130,149],'The pilots are training for an all-weather relay. Test their formation.'],
 ['Ship of the sky',3,'escort',[142,149,6,130,18],'Fly to a drifting mail barge and guide its mascot, Jigglypuff, home.','fly',null,39],
 ['A storm unbound',0,'boss',[135,125],'Lightning runs between the roosts without a single cloud in sight.',null,'storm']
])
district([
 ['The last delivery',0,'escort',[68,94,143,149,97],'Walk with Farfetch’d on the last delivery. One bag of letters is waiting at the edge of the city.',null,null,83],
 ['A forgotten name',1,'capture',[137,132,122,101,65],'An artificial life left behind in the laboratory has started asking for company.'],
 ['Gatehouse debt',2,'siege',[143,9,65,68,112,113],'Take the gatehouse from the last royal tax collector.',null,null,null,'Rock'],
 ['Above the fault',3,'survive',[149,94,6,130,65,3],'Get the mason’s children through the last aftershock.'],
 ['The charter',4,'duel',[149,143,94,131,65,25],'Meet Ren again and see what he has learned on the road.'],
 ['The scorched road',0,'boss',[6,59],'Dig beneath an ash fall to find the source of a second summer.','burrow','ash'],
 ['The mind below',2,'boss',[65,94],'A second heartbeat echoes through the empty palace. Follow it into the ravine.',null,'quake']
])
export const routes=[
 [0,1],[0,2],[1,2],[1,3],[2,3],[2,5],[3,4],[3,5],[3,7],[4,5],[4,6],[4,7],[5,6],[6,7]
]
export const atlasPoints=[[17,70],[43,75],[14,39],[36,48],[86,70],[29,18],[84,21],[61,34]]
export const atlasFocus=[[17,60],[43,67],[15,32],[36,41],[87,61],[26,12],[84,11],[61,24]]
export const populations=[
 [10,13,16,19,21,25,43,46,52,56,69,84,11,14,17,20,29,32,1,4,7,133,39,102,113,114],
 [54,60,72,90,98,116,118,129,79,86,61,55,99,117,119,120,73,62,80,91,121,8,134,130,131],
 [27,41,50,66,74,104,111,28,42,51,67,75,95,105,106,107,112,68,76,30,33,81,127,128,143],
 [23,35,48,63,88,92,96,109,44,47,49,64,93,97,70,110,24,40,45,71,89,94,122,132,12,15],
 [37,58,77,81,100,109,126,38,59,78,82,101,5,136,6,53,57,108,115,34,31],
 [86,90,91,87,124,131,138,140,139,141,79,80,9,36,39,134,143,142,147],
 [16,21,83,84,100,125,17,22,85,18,135,26,123,127,142,148,149,6,103,130,113,128],
 [29,32,52,63,92,96,100,132,137,147,148,31,34,36,65,94,143,149,2,3,9,6,122,133,135]
]
export const habitat=id=>regions.filter(r=>populations[r.id].includes(id)||requests.some(q=>q.edict&&q.region===r.id&&q.enemy[0]===id)||id===150&&r.id===7)
export const trailGifts=['Leaf Stone','Water Stone','Iron band','Moon Stone','Fire Stone','Star prism','Thunder Stone','Dawn ribbon']
export const passes={swim:'Surf',climb:'Climb',fly:'Fly',burrow:'Dig',phase:'Teleport'}

