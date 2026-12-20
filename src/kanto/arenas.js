// A different board for each badge. Columns 0–2 and 8–10 always
// leave room for reserve switches and several viable formations.
export const gymBoards=[
 [2,'ruins',[
 '.12R2454R2.',
 '11323444322',
 '1123R33R332',
 '1bcccddcc21',
 '11b11bb1121',
 '212R2232321',
 '22223334432',
 '.113r34R22.']],
 [1,'port',[
 '.11~~~~~11.',
 '1bb==~==bb1',
 '11~~1~1~~11',
 '1b=======b1',
 '11~~1~1~~11',
 '11b11~11b11',
 '1bb=====bb1',
 '.11~~~~~11.']],
 [7,'gate',[
 '.1bb22Rbbb.',
 '1bb~221~bb1',
 '1b1R1b1R1b1',
 '1b111b111b1',
 '2bbbcccbbb2',
 '1b1R1b1R1b1',
 '1bb~111~bb1',
 '.1bb22Rbb1.']],
 [0,'grove',[
 '.21T222T12.',
 '2112T2T2112',
 '11b=====b11',
 '11b~111~b11',
 '11bT111Tb11',
 '11bb1T1bb11',
 '122bbbbb221',
 '.2T12221T2.']],
 [3,'grove',[
 '.11vv22vv1.',
 '11v1T21v111',
 '1b111v11Tb1',
 '1bTvvbvv1b1',
 '1b11vb11Tb1',
 '11vv1bvv111',
 '1bb11111bb1',
 '.11vT1Tv11.']],
 [7,'lab',[
 '.22R343R22.',
 '222c222c222',
 '11cR3b3Rc11',
 '11b11b11b11',
 '11bR1b1Rb11',
 '11c13b31c11',
 '222c222c222',
 '.22R343R22.']],
 [4,'lab',[
 '.22R3^3R22.',
 '11223^32211',
 '11b2R1R2b11',
 '11b^^2^^b11',
 '11bbcccbb11',
 '22c2R1R2c22',
 '12223^32221',
 '.12R3^3R21.']],
 [2,'gate',[
 '.12R343R21.',
 '22233c33222',
 '12R2ccc2R21',
 '11b2R1R2b11',
 '11b11b11b11',
 '12R22322R21',
 '223ccdcc322',
 '.22R343R22.']]
]

// Rematches keep the Gym's footprint, entrances and signature move.
// The middle lanes change. Trainers can plan for the announced conditions.
export const rematches=[
 ['Sandstorm','The quarry lifts a second ridge. Take the short stairs before the sand starts wearing you down.',[[4,4,'stone',2],[5,4,'road',3],[6,4,'stone',2]]],
 ['Thunder','The middle bridge has flooded. The pool carries Electric attacks. Watch the lightning forecast.',[[4,3,'water',0],[5,3,'water',0],[6,3,'water',0]]],
 ['Thunder','Two live channels meet the central platform. Ground types can hold the crossing during a storm.',[[4,3,'water',0],[6,3,'water',0],[5,4,'stone',2]]],
 ['Sun','Sunlight lets Solar Beam fire immediately. A low garden wall divides the two paths.',[[4,4,'grass',2],[5,4,'grass',3],[6,4,'grass',2]]],
 ['Rain','The marsh covers the center. Rain strengthens Water moves. Keep an exit clear for a poisoned partner.',[[5,2,'water',0],[5,3,'marsh',0],[5,4,'marsh',0]]],
 ['Snow','The raised side platforms leave a low strip of snow between them. Watch for Whirlpool pulling you off the high ground.',[[4,3,'stone',3],[5,3,'snow',1],[6,3,'stone',3]]],
 ['Sandstorm','Sand whips across the crater. Watch the lava near the ridge. If Charizard uses Blast Burn, it must recharge on its next turn.',[[4,3,'stone',2],[6,3,'stone',2],[5,2,'lava',1]]],
 ['Clear','Both ramps now lead to the high center. Giovanni will try to break it under your feet.',[[4,4,'sand',2],[5,4,'road',3],[6,4,'sand',2]]]
].map(([weather,brief,changes])=>({weather,brief,changes}))
export function rematchCourt(field,id){
 for(const [x,z,kind,h] of rematches[id].changes)Object.assign(field.tiles[x+field.w*z],{kind,h})
 return field
}
