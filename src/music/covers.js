import {landmarks} from '../kanto/atlas.js'

// Keep the Music Room and the downloadable record sleeves in sync.
// Night scenes pick a close crop of the actual location on the Kanto atlas.
const covers={
 route209:['sky-greenway',25,'r1'],
 opening:['sky-greenway',133],story:['atlas',7],lesson:['sky-headland',9],prep:['sky-greenway',133],
 wild:['sky-greenway',19],battle:['sky-ridge',6],gym:['sky-saffron',65],boss:['cave',150],
 danger:['cinder',94],victory:['sky-indigo',149],defeat:['sky-lantern',104],
 vale:['sky-greenway',1,'pallet'],strand:['sky-headland',131,'vermilion'],range:['cave',35,'moon'],
 fen:['sky-lantern',93,'lavender'],isles:['cinder',59,'cinnabar'],winter:['winter',87,'seafoam'],
 reach:['sky-indigo',18,'indigo'],crown:['sky-saffron',65,'saffron'],
 centre:['sky-greenway',113],finale:['sky-indigo',6],ending:['sky-indigo',151],
 catch:['sky-greenway',16],heal:['sky-greenway',113],evolve:['sky-headland',134],
 showdown:['sky-indigo',9],encore:['sky-indigo',3]
}
export function coverArt(key){
 const night=key.endsWith('-night')
 const [scene,no,place]=covers[key.replace(/-night$/,'')]
 const location=night&&landmarks[place]
 return {art:night?'atlas-night':scene,no,x:location?location.x/12.6:50,y:location?location.y/8.4:50,night}
}
