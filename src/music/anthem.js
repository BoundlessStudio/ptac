import {part,track} from './charts.js'
import {call,response,tempo} from './sunbrook.js'

// Concert score. The two fight loops and the Music room cut below all
// use these bars. C and its relative minor give way to the title's D.
const play=(kind,chords,lead,reply,kit,options={})=>{
 const bars=chords.split(' ').length
 const words=typeof kit==='string'?kit.split('|'):kit
 const beat=Array.from({length:bars},(_,i)=>words[i%words.length]).join('|')
 const answer=Array.isArray(reply)?reply.join('|'):reply||Array(bars).fill('-').join('|')
 return {...part('fight',chords,Array.isArray(lead)?lead.join('|'):lead,answer,'',beat),band:{kind,...options}}
}
const eighth=['K..kS.k.K.K.S..k','K.k.S..KK..kS.k.','K..kS..kK.K.S..K','K..KS.k.K.k.S.ss']
const wide=['K...S..KK.K.S..k','K..kS.k.K..KS..k','K.K.S..kK..kS.K.','K..KS.k.K.k.S.ss']
const start=play('start','Am F C G',
 ['r8 A3^B c2.e2','d3cA2.F2 G3A c2.d2','e6~r2 G2cd e2g2','d8^ r2G2A2B2'],
 ['r8 E3^G A2.c2','B3AF2.C2 E3F A2.B2','c6~r2 E2GA c2e2','B8^r8'],
 ['K..K..K.S...K..k','K..K..K.S..kK.s.','K...S.k.K.K.S..K','K..KS.s.K.sSSsss'],{twin:true})

const verse=play('verse','Am F C G Am F Dm E7',
 ['r2E2. A3B c2.A3GE2','F6~r2 E2F2 A2.c2','B3AG2E2 G4~r2DE','G2.G2A3B d4^c2.B2',
 'A4~r2E2 A3B c2.A2','F3GA2.c2 f4^e2c2','d4~r2 A2 G2.A2D2F2','E6~r2 E2.G+2B2d2'],
 null,eighth)
const rise=play('climb','F G Em Am G:F C/E Dm Gs:G7',
 ['c3~A F3G A4~r2c2','B3~G D3G B6~A2','G3B e2^d2 B4~G2.B2','c8~r2e2 d2c2',
 'B2.d2g3d c2.A3GF2','G4!c4 e4^r2G2','A2.d3cA2 d2.f3ed2','g8^r4 G2.B2'],
 ['A3~F C3D F4~r2A2','G3~D B,3D G6~F2','E3G B2^A2 G4~E2.G2','E8~r8','-','-','F2.A3GF2 A2.d3cB2','d8^r8'],
 [...wide,...wide.slice(0,3),'K..KS.tsK.Ssssss'],{twin:true})

// A two-bar question followed by a long answer. Restate it over the
// moving bass with a different ending the second time around.
const shout='c4!G2e4^ d2.c4~'
const road='B6~r2 G2A2B2d2'
const soar='e3^d c2.G2 A2.c4~r2'
const chorus=play('open','C G/B Am F C/E G Dm F:G',
 [shout,road,soar,'f6^e2 c4~G2.A2',shout,'g6^r2 B2d2 g2f2','e3d d2.A2 f3e d2c2','A4~c4 d4^r2G2'],
 [call,response,'E2!Ac e3!B c2.a3^g3~','A2cf a3g f2.c2A2G2',
 'E2!Gc e3!G A2.g3^e3~',response,'F2!Ad f3!A B2.d3^A3~','F2Ac f2c2 G2Bd g2d2'],
 wide,{chip:true})
const chorusB=play('wide','C G/B Am Em/G F G Am F:G',
 [shout,road,soar,'g6^e2 d6~G2','c3A f4~d3c A2.c2','B2d2 g4^ f2e2 d2.B2','c8~r2 A2 c2.e2','f4e2d2 B4~r2G2'],
 ['G4!E2c4^ B2.G4~','G6~r2 D2E2G2B2','c3^B A2.E2 E2.A4~r2','e6^B2 B6~E2',
  'A3F c4~A3G F2.A2','G2B2 d4^ d2c2 B2.G2','A8~r2 E2 A2.c2','d4c2A2 G4~r4'],
 [...wide,...wide.slice(0,3),'K..KS.k.KsSsssss'],{twin:true})

// The bridge strips down to half time. In battle the song can wait here
// and cycle back through the verse for as many turns as the player takes.
const bridge=play('half','Am G F C/E Dm Am F G',
 ['r8 e4^d2c2','B6~r2 G2B2d2g2','f8~r2c2d2e2','G6~r2 E3G B2G2',
 'A3^G A2d2 f3e d2A2','c6~r2 E2A2c2e2','f3^e d2c2 A2F2A2c2','B4!G4 d4^B2G2'],
 [call,response,'F2!Ac f3!c d2.a3^f3~','E2!Gc e3!B c2.g3^e3~','-','-','-','-'],
 ['K..k..k.S..kK.k.','K...K.k.S...K..s','K..k..k.S..kK.k.','K..k..k.S..kS.ss','K.k.K...S..K..K.','K..k..k.S...K.k.','K...S..kK.K.S..k','K..KS..kK..KSSss'],{chip:true})

// One bar of A major (the new dominant) announces the whole-step lift.
// Leave the first half of the next bar to the very first handheld notes.
const turn=play('lift','A7','A3!E A2.c+2 e4^r4',null,'K..K..K.S.Ssssss')
const up=p=>({...p,transpose:2})
const high=up({...chorus,tune:['r8 e4^d2.c2',road,soar,'f6^e2 c4~G2.A2',shout,'g6^r2 B2d2 g2f2',
 'e3d d2.A2 f3e d2c2','A4~c4 d4^r2G2'].join('|'),band:{kind:'wide',chip:true,returning:true}})
const race=up(play('solo','Am G/B C Dm Am G F G',
 ['A2.c2 e2^d2 ceag e2.c2','B2d2 g3^f d2.B2 G2.d2','e6~ r2 Gcde g2.e2','f3e dcAF D2.A2d2f2',
  'a6^g2 e2.c2 A2.c2','B2d2 g3^f d2.B2 G2.d2','c2A2 cdef a4~g2f2','g8^r2d2 f2.g2'],
 ['E2.A2 c2^B2 Acfe c2.A2','G2B2 d3^d B2.G2 D2.B2','c6~r2 EGAc e2.c2','d3c BAGD A,2.F2A2d2',
  'e6^e2 c2.A2 E2.A2','G2B2 d3^d B2.G2 D2.B2','A2F2 AGBc f4~e2d2','d8^r2B2 d2.e2'],
 [...eighth,...wide],{twin:true}))
const closing=up(play('wide','F G Am G/B F G C G',
 ['a4^g2f2 e2.c4~r2','d6^r2 B2d2 g2f2',soar,'B4!d3f g6^r2',
  'a4^g2f2 e2.c3d e2','d4~B4 g4^e2.d2','c10~r2 e2.c2','d6~G2 B2d2 g2.d2'],
 ['F2!Ac f3!c d2.a3^f3~',response,call,response,
  'A2cf a3g f2.c2A2G2','G2Bd g3d B2.d2G2B2',call,response],
 [...wide,...wide.slice(0,3),'K..KS.hkK.sSssss'],{chip:true,returning:true}))

// The concert cut resolves on a held D. In combat this cadence is left
// open, ready for either another pass through the chorus or the win cue.
const bow=up(play('bow','F G C',
 ['a6^g2 f3e d2c2','B4!d4 g2.d2B2G2','c14~r2'],
 ['f6^e2 d3c A2F2','G4!B4 d2.B2G2D2','G14~r2'],
 ['K.K.S..kK.K.S..k','K..KS.K.S.Ssssss','K...............'],{twin:true}))
const before=[verse,rise,chorus,chorusB,bridge]
const after=[high,race,up(chorusB),closing]
const arrangement=(intro,loop)=>track('The Very Best',tempo,0,intro,loop,1)
export const finale=arrangement([start,...before,turn],[...after,bow])
export const showdown=arrangement([start],before)
export const encore=arrangement([turn],after)

