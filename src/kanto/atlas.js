// Positions use the map artist's 1260 × 840 reference. The renderer can
// change scale independently of travel, discoveries or encounter rolls.
export const towns=['pallet','viridian','pewter','cerulean','vermilion','lavender','celadon','fuchsia','saffron','cinnabar']
export const flyRule='Take off outdoors. Choose a town or city you’ve visited. It must have a Pokémon Center.'
export const gymPlaces=['pewter','cerulean','vermilion','celadon','fuchsia','saffron','cinnabar','viridian']
export const landmarks={}
// A destination such as Silph Co. already ends with a full stop.
export const placeEnding=p=>p.name.endsWith('.')?p.name:p.name+'.'
// Keep the selectable name intact in prose. A route is on the map,
// a town contains an activity, and landmarks such as Mt. Moon use “at”.
const prefixes={
 meadow:'in the',r24:'on',moon:'at',bill:'at',silph:'at',dojo:'at the',anne:'aboard the',
 hideout:'in the',plant:'in the',safari:'in the',r17:'on',cinnabar:'on',seafoam:'in the',
 lab:'at',victory:'on',indigo:'at',fishing:'at the',islet:'on the',reserve:'in the',
 grove:'in the',garden:'at'
}
export const atPlace=p=>(prefixes[p.id]||(/^r\d+$/.test(p.id)?'on':'in'))+' '+p.name
export const atEnd=p=>placeEnding({name:atPlace(p)})
export const routes=[]
export const biomes=['Meadows','Coast','Foothills','Wetlands','Volcano','Ice caverns','Highlands','Metropolis']
const groups={
 meadow:[16,19,69,43,21,83,18],forest:[10,11,13,14,25,46,48,12,15],
 pasture:[16,19,29,32,56,21,17,31,34],quarry:[27,74,41,66,75,28,95,76],
 moon:[41,74,35,46,39,42,75,36,95],brook:[54,60,79,118,61,129,62,130],
 cape:[43,48,63,69,52,17,70,122,71],port:[72,98,90,116,129,99,83,131],
 coast:[72,73,79,116,118,120,129,130,131,147],tunnel:[50,51,27,74,95,76],
 rock:[74,66,41,104,67,75,42,95,76],electric:[81,82,100,101,25,26,88,125,132],
 night:[92,93,104,96,97,105,94,132],garden:[37,43,44,52,53,69,70,102,114,45,71],
 road:[19,20,21,22,23,24,27,48,49,84,85,108,143],fen:[48,54,60,61,79,88,102,103,114,115],
 safari:[29,30,32,33,46,47,84,102,111,113,115,123,127,128,147],
 surf:[72,73,79,80,86,90,98,116,117,119,120,121,130,131,148],
 ice:[41,54,55,79,86,87,90,91,124,131],mansion:[37,38,58,59,77,88,89,109,110,126,132],
 high:[56,57,66,67,74,75,77,78,111,112,68,76,95,149],
 cave:[42,55,64,65,67,75,82,97,101,105,112,113,132,143,148,149],
 suburbs:[16,19,52,56,58,63,96,100,122,108],fish:[60,61,79,98,118,119,129,130,147,148],
 ferry:[72,80,86,90,99,116,117,121,131,147,148],grove:[10,13,25,43,46,49,102,103,113,123,127],
}
groups.pass=[...groups.high,42]
function place(id,name,x,y,region,map,habitat,detail,opts={}){
 const n=Object.keys(landmarks).length
 const kind=towns.includes(id)?'town':id.startsWith('r')&&/^r\d+$/.test(id)?'route':'landmark'
 landmarks[id]={id,n,name,x,y,region,map,kind,detail,habitat,center:kind==='town'||id==='indigo',...opts}
}
place('pallet','Pallet Town',125,603,0,1,'meadow','Oak’s laboratory looks out over the first stretch of grass.')
place('r1','Route 1',117,543,0,0,'meadow','A short crossing between the lab and Viridian City.')
place('meadow','Route 1 meadow',167,535,0,1,'meadow','Tall grass hides a second group of wild partners.')
place('viridian','Viridian City',120,455,0,4,'pasture','Rest your team and choose which Gym to visit first.')
place('r2','Route 2',248,368,0,2,'pasture','The old cart path winds around the forest.')
place('forest','Viridian Forest',120,305,0,3,'forest','Learn to link moves under the trees, or hunt for Pikachu.')
place('pewter','Pewter City',356,154,2,14,'quarry','Brock’s quarry and the museum share a ridge.')
place('r3','Route 3',489,156,2,11,'quarry','A narrow suspension bridge leads to the mountain.')
place('moon','Mt. Moon',666,143,2,12,'moon','Investigate strange tracks near the fossil dig.',{cave:true})
place('r4','Route 4',760,154,2,10,'moon','A shelf above the river overlooks Cerulean City.')
place('cerulean','Cerulean City',892,137,1,9,'brook','Pool lanes and canals meet at Misty’s Gym.')
place('r24','Nugget Bridge',972,80,1,8,'cape','The bridge crew have a curious offer.',{number:24})
place('r25','Route 25',1047,57,1,7,'cape','The cape path ends at a small research cottage.')
place('bill','Sea Cottage',1114,27,1,5,'cape','Bill keeps the regional PC network running.',{indoor:true})
place('cave','Cerulean Cave',778,76,7,38,'cave','Only the Champion can enter the sealed research cavern.',{cave:true,gate:'champion'})
place('r5','Route 5',850,211,0,2,'suburbs','Take the south path to Saffron.')
place('saffron','Saffron City',746,351,7,36,'suburbs','Sabrina’s Gym, the Dojo and Silph Co. share a busy district.')
place('silph','Silph Co.',785,260,7,37,null,'Security lifts connect the research floors.',{indoor:true})
place('dojo','Fighting Dojo',671,304,7,35,null,'Two fighting styles. Choose which partner to train first.',{indoor:true})
place('r6','Route 6',721,421,0,1,'suburbs','The warehouse road runs down to the port.')
place('vermilion','Vermilion City',843,479,1,6,'port','Meet Lt. Surge, board the S.S. Anne or take the Cinnabar ferry.')
place('anne','S.S. Anne',934,556,1,6,null,'A whistle sounds from the promenade deck.')
place('diglett','Diglett’s Cave',626,450,2,13,'tunnel','Diglett carved a shortcut toward Pewter.',{cave:true})
place('r7','Route 7',605,380,0,2,'garden','A row of elms marks the road to Celadon.')
place('celadon','Celadon City',456,346,0,4,'garden','Rooftop gardens, the Department Store and the Game Corner.')
place('hideout','Rocket Hideout',511,307,7,36,null,'There is a freight elevator behind the Game Corner.',{indoor:true})
place('r8','Route 8',968,388,0,0,'road','The eastern road passes under the city walls.')
place('lavender','Lavender Town',1083,376,3,17,'night','A town of caretakers in the shadow of Pokémon Tower.')
place('tower','Pokémon Tower',1144,317,3,18,'night','The upper floors are hidden behind a spectral veil.',{indoor:true})
place('r9','Route 9',1014,154,2,11,'rock','Follow the falls toward Rock Tunnel.')
place('rock','Rock Tunnel',1100,165,2,12,'rock','Illuminate the passage to find a safe path.',{gate:'flash',cave:true})
place('r10','Route 10',1031,262,2,10,'rock','An old service track serves the Power Plant.')
place('plant','Power Plant',1168,239,7,36,'electric','Electric Pokémon gather around the flooding turbines.',{gate:'swim',indoor:true})
place('r11','Route 11',1002,478,0,0,'road','Lorries wait to unload at the harbor.')
place('r12','Route 12',1103,452,1,8,'fish','A sleeping Snorlax blocks the fishing pier.')
place('r13','Route 13',1070,545,1,7,'road','A coastal maze marks the old customs trail.')
place('r14','Route 14',845,599,1,5,'fen','Sea birds roost along the boardwalk.')
place('r15','Route 15',697,621,3,16,'fen','Watch for movement under the lily pads.')
place('fuchsia','Fuchsia City',505,615,3,19,'fen','Koga watches the trails at the edge of the Safari Zone.')
place('safari','Safari Zone',555,536,3,15,'safari','A warden leads excursions through rare habitats.')
place('r16','Route 16',379,412,0,3,'road','To open Cycling Road, get the sleeping Snorlax off the pier on Route 12.')
place('r17','Cycling Road',356,484,6,33,'road','Race downhill from Celadon to the coast.')
place('r18','Route 18',380,599,3,17,'fen','Cliffs give way to Fuchsia’s wetlands.')
place('r19','Route 19',537,676,1,25,'surf','Cross the surf south of Fuchsia.',{gate:'swim'})
place('seafoam','Seafoam Islands',465,756,5,27,'ice','Push boulders into the current to reach the ice cavern.',{gate:'strength',cave:true})
place('r20','Route 20',322,765,1,26,'surf','An open-water path between the islands.',{gate:'swim'})
place('cinnabar','Cinnabar Island',189,758,4,24,'mansion','Blaine’s Gym and the fossil lab stand below the volcano.')
place('mansion','Pokémon Mansion',126,707,4,22,'mansion','Research notebooks survive in the ruins.',{indoor:true})
place('lab','Cinnabar Lab',222,731,4,21,null,'Scientists here can restore fossil Pokémon.',{indoor:true})
place('r21','Route 21',205,662,1,8,'coast','A waterway connects the volcano to Pallet Town.',{gate:'swim'})
place('r22','Route 22',51,409,6,30,'pasture','A training trail runs west from Viridian City.')
place('r23','Route 23',48,267,6,31,'high','The gatehouse checks all eight Badges.',{gate:'badges'})
place('victory','Victory Road',100,201,6,32,'pass','Shift the stone to climb toward the League.',{gate:'strength',cave:true})
place('indigo','Indigo Plateau',121,88,6,34,null,'Five battles stand between you and the Hall of Fame.',{gate:'badges'})
place('fishing','Cerulean fishing pier',925,216,1,5,'fish','The local fishing club shares its best spot.',{gate:'anglers'})
place('islet','Harbor islet',1033,688,1,6,'ferry','A quiet stop on the mail ferry.',{gate:'ferry'})
place('grove','Hidden grove',544,250,0,3,'grove','Cut a path between Celadon City and Route 3.',{gate:'cut'})
place('reserve','Warden’s reserve',604,541,3,16,'grove','A second Safari habitat protected by the wardens.',{gate:'reserve'})
place('garden','Oak’s field station',206,584,0,1,'garden','Oak studies unusual tracks in this secluded garden south of Pallet Town.',{gate:'research'})
export const places=Object.values(landmarks)
function connect(path,method='walk',gate=''){
 const nodes=path.split(' ')
 for(let i=1;i<nodes.length;i++){
  const a=nodes[i-1],b=nodes[i]
  if(!landmarks[a]||!landmarks[b])throw Error('Unknown stop '+a+' / '+b)
  routes.push({a,b,method,gate})
 }
}
connect('pallet r1 meadow viridian r2 pewter r3 moon r4 cerulean r24 r25 bill')
connect('viridian forest pewter')
connect('viridian r22 r23 victory indigo')
connect('viridian r18 fuchsia r15 r14 r13 r12 r11 vermilion r6 saffron r5 cerulean')
connect('cerulean r9 rock r10 lavender r8 saffron r7 celadon r16 r17 r18')
connect('viridian celadon','coach')
connect('r16 r17','bicycle','flute')
connect('r12 lavender','footpath','flute')
connect('r10 plant','water')
connect('cerulean cave')
connect('cerulean fishing')
connect('saffron silph')
connect('saffron dojo')
connect('vermilion anne')
connect('vermilion diglett r2')
connect('celadon hideout')
connect('celadon grove r3')
connect('lavender tower')
connect('fuchsia safari reserve')
connect('pallet garden')
connect('fuchsia r19 seafoam r20 cinnabar r21 pallet','water')
connect('vermilion cinnabar','ferry')
connect('vermilion islet','ferry')
connect('cinnabar lab')
connect('cinnabar mansion')
// Optional paths opened through field exploration. None gates a Gym.
connect('r1 viridian','footpath','hedge')
connect('moon r5','tunnel','shaft')
connect('r19 r20','water','channel')
// The free western trail avoids Snorlax. The bike path is a genuine shortcut.
routes.splice(routes.findIndex(r=>r.a==='r16'&&r.b==='r17'&&!r.gate),1)
export const adjacent=id=>routes.flatMap(r=>r.a===id?[{...r,to:r.b}]:r.b===id?[{...r,to:r.a}]:[])
export const whereabouts=c=>landmarks[c.place]||landmarks.pallet
export const homeTown=c=>landmarks[c.lastCenter]||landmarks.pallet
// Preserve each habitat's native families. Local residents distinguish adjacent
// stops without duplicating an individual or changing any existing wild source.
const residents={
 pallet:[52,114],r1:[10],meadow:[13,25],viridian:[83,30,33],r2:[10,13,114],forest:[114],
 pewter:[104],r3:[21,56],moon:[27],r4:[54,19],cerulean:[120,147],r24:[52,54],
 r25:[16,114],bill:[98,79],r5:[43],saffron:[81,132],r6:[54,98],vermilion:[100],
 diglett:[41],r7:[16,21],celadon:[52,96],r8:[96,109],lavender:[39,52],tower:[41],
 r9:[21,27],rock:[50],r10:[81,100],r11:[100,96],r12:[72],r13:[54,118],r14:[16,72],
 r15:[43,48,108],fuchsia:[29,32],safari:[114],r16:[84,88],r17:[56,77],r18:[84,108],
 r19:[118,147],seafoam:[72,147],r20:[54,147],cinnabar:[72,116],mansion:[96],
 r21:[98,86],r22:[56,21,95],r23:[22,84],victory:[41,104],fishing:[116,90],
 islet:[98,129],grove:[114],reserve:[115,128,114],garden:[10,13,16]
}
const homes=new Map(places.map(p=>[p.id,[...new Set([...(groups[p.habitat]||[]),...(residents[p.id]||[])])]]))
export const localPool=p=>homes.get(p?.id)||groups[p?.habitat]||[]
export const populations=biomes.map((_,r)=>[...new Set(places.filter(p=>p.region===r).flatMap(localPool))])
export const locationsFor=id=>places.filter(p=>localPool(p).includes(id))
export const numRoute=id=>/^r\d+$/.test(id)?Number(id.slice(1)):null
export const ecosystems=groups
