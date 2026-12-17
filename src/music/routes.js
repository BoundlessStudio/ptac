import {part,track} from './charts.js'

// The eight regions have their own melodies. The night arrangements change
// the pulse colors, let the percussion recede and give the melody more time.
const gate=part('stroll','C C/E F G C Am Dm G7',
 'E2.r2G3A c4~G2E2| D2E2G4 r2EG c2G2| A2.r2F3G A4~F2D2| B,2D2G4 r2DE G2B2 | c2.r2G3A e4d2c2| A4^r2c2 E6G2| F2A2d4 c3BA2F2|G6~r2 D2.E2FGAB',
 'C3DC2B,2 C4r4| C2D2E2F2 G2E2C4| F3GC2E2 F4r4| G,2B,2D2E2 F2D2B,4|E2G2E2F2 G4F2E2|C4A3G E2C2A,4|D2F2A4 E3DE2D2|B,3DD2E2 G2F2E2D2')
const path=part('breeze','Am G/B C C7 F Fm C G',
 'A6~E2 C2E2G2A2 |B4d3c B2G2D2F2|E4.r2G2 c8~|r2B-2G2E2 C4D2E2|F6A2 c2.A2G2F2| A-2.F2A-2c2 d4~r4| G3EG2c2 E4G2c2| d6B2 G4r4')
const seed=part('ferry','C G/B Am C7 F C/E Dm:G7 C',
 'E2.r2G3A c4~G2E2|D2G2B4 r2GB d2B2 |c2.r2E3G A4~E2C2| B-2c2G4 E4.r4 |A2c3d f2 e2d2c2A2|G3E C2E2 G4~r4 |F3DA2c2 B2.A2G2B2 |c8~r4 G2.E2')
export const vale=track('Greenwake, Good Morning',128,2,[],[gate,path,seed],.847)

const tide=part('salt','C Am Dm G7 C/E Am Dm:G C',
 'G3EG2 c4G2| A6~r2EGAB| d3cA2 F3D2F|G6~ r2D2E2|G3EG2 e3d2c|A6~r2E2G2|F3A2c B3G2D| E6~r3EGc',
 'E3CE2 G4E2| C2A,2E2 C4E2| F3ED2 A,2C2D2|B,4D2 G2A2B2| c3G2E c3B2G| E2C2E2 A4E2| D3F2A G3F2D| C2E2G2 c4r2')
const coral=part('waltz','F G/F Em Am Dm E7 Am C7',
 'c6~ A2c2e2 |d3cB2 G3B2d | e6~B3c2d |c2A2E2 A4r2| F3G2A d3c2A|G+3AB2 e3d2B| A3c2B A2E2C2| E3G2B- c4G2')
const docks=part('salt','F C/E Dm G7 C Am Dm:G7 C',
 'A3F2A c4A2 |G6~r2E2G2| F3ED2 A3G2F | B,2D2F2 G4B2 |c3G2c e3d2c|A3E2A c3B2A|F3DA2 G3DB,2|C8~r4')
export const strand=track('Saltglass Harbor',101,5,[],[tide,coral,docks],.845)

const bell=part('climb','C C G G7 F C/E Dm G7',
 'C4!r2G2 E2.G2r4 | c6~G2 E4D2C2 |B,4!r2D2 G2.B2r4 | d6~B2 G2D2F4 | A2.c2r2F2 A2.c2r2F2 | G2.c2r2E2 G4E2C2 |F3GD2A2 c6A2|B2.A2G2D2 G4r4',
 'G2C2r2E2 C4D3C| E4r2C2 G2C2E4|D2B,2r2D2 G4F3D| G4r2F2 D2B,2D4|F2.A2r2C2 F2.A2r2C2|E2.G2r2C2 E4G2E2 |D3EC2F2 A6F2|G2.F2D2B,2 D2G2B4')
const ore=part('camp','Am Am/G F E7 Am/G D/F+ Dm G7',
 'A6c2 B3AE2C2 |E4.G2A2 c2A2G4 |F4r2A2 c2.A2G2F2|E6~r2 G+2B2e2d2 | c4~r2e2 A4E4| d4~r2f+2 A4D4|F2A2d2e2 f4d2A2| B6G2 D4r4')
const lifts=part('march','C E7 Am F Dm C/E F:G7 C',
 'C4!r2G2 E2.G2c4 | B6G+2 E2.B2e4| A3B c2A2 E4~G2A2| F3G A2F2 C8~|D3F A2d2 f4d2A2|c3E G2c2 e4d2c2 | A2F2C2F2 D2B,2D2G2| c6~r2 G2E2C4')
export const range=track('Up the Ore Lifts',136,0,[],[bell,ore,lifts],.858)

const glow=part('lamp','Am Bm E7 Am Dm Am/C B- E7',
 'E3Ar4 c6~B2|F+3Br4 d6~c2| B2.G+2E2B,2 D4r4 | C2.E2A2c2 B2A2E4| D3Fr4 A6F2| E3Gr4 c6B2| F2.A2B-2d2 c4B-2F2|G+6~r2 E4r4',
 'r4A,2E2 A2E2C2E2|r4B,2F+2 B2F+2D2F+2 | G+3BE2G+2 B2G+2E2D2 | C4r4 E4r4 |r4D2F2 A2F2D2A,2| r4E2G2 A2G2E2C2 |D4F2B-2 D4F2D2| E2G+2B2D2 E2G+2B2E2')
const moon=part('tale','F Dm Em Am F B- Es E7',
 'c6~A2 F3G A2c2 | d6~r2 A4F4|G6~B2 e3dB2G2| A8~r4 E2A2| F3G A2c2 f6e2|d2.A2B-3c d4r4| B2E2A4 B4d2c2|B4G+4 E6r2')
const wick=part('ripple','Am Bm E7 Am Dm F E7 Am',
 'E3Ar4 c6~B2 |F+3Br4 d6~c2| B3G+ E2D2 B,4r2E2| A4E2C2 E6r2|D4F2A2 d6~A2|c4A2F2 C6r2|B,4D2E2 G+2B2d2B2| A8~r8')
export const fen=track('Lanterns in the Reeds',106,1,[],[glow,moon,wick],.829)

const strike=part('ember','Am D Am E7 Am D F E7',
 'A3!EA2r2 c2.A3E r2| F+3DF+2r2 A2.c2B2A2 | E2.A3E r2 A3B c2A2|B4^G+4 E6r2| A3!EA2r2 c2.A3E r2| F+3DF+2r2 A2.d2e2f+2 | f3ec2A2 F2.A3G F2|E6~r2 B,2D2E2G+2',
 'E2.C2r2E2 A2.E2r2C2| D2.A,2r2D2 F+2.A2G2F+2 | E3CE2C2 A,4r4| B,2D2E2G+2 B2.G+2E4| E2.C2r2E2 A2.E2r2C2| D2.A,2r2D2 F+2.A2B2c2| c3BA2F2 C2.F3E D2| B,4E2F2 G+4E4')
const sparks=part('breeze','C B- F C Dm Am F E',
 'e6c2 G2.c2r4|d6B-2 F2.B-2r4| A3cF2A2 c4d2c2|G6~r2 E2F2G2A2| F2.D2F3A d6c2|E2.C2E3A c6B2| A3G F2E2 C4F2A2|G+4E4 B4r4')
const hearth=part('ember','Am D Am G7 F Dm Es:E Am',
 'A3!EA2r2 c2.A3E r2 |F+3DF+2r2 A2.c2B2A2|e4^c3d e4c2A2 |B4G2B2 d2.B3G D2| A2.c2r2F2 c2.f2r2c2|A2.d2r2F2 A4d2e2|B3A E2B,2 E3G+ B2d2 |c2A2r2E2 A6~r2')
export const isles=track('Firefly Foundry',142,-1,[],[strike,sparks,hearth],.839)

const ice=part('waltz','C Em/B Am G F C/E Dm G7',
 'G6~r2E2G2| B4~r2 G3E2G|A3G2E C4E2| D8~r4 |F6~r2A2c2|e3d2c G4E2| F3G2A d3c2A| B6~ r2ABcd',
 'C2E2G2 E2C2E2 | D2B,2E2 G4E2 |C2E2A2 E2C2A,2| B,2D2G2 B2G2D2 |F2A2c2 A2F2C2| G2c2A2 E2G2C2| D2F2A2 F2D2C2|B,2D2G2 D2G2B2')
const frost=part('waltz','Am Em F G C/E A7 Dm G',
 'e3c2A E6~ |B3G2E B,6~ |A3c2f e3c2A| G6~r2E2F2| G4c2 e4d2| c+4A2 E3A2G| F3ED2 A3GF2 | D2G2B2 d4~r2',
 'C3E2A c3A2E|B,3E2G B3G2E|C2F2A2 c2A2F2 |B,2D2G2 B2d2B2 | E2G2c2 B2c2G2|A,2C+2E2 G2E2C+2 |D2F2A2 F2D2C2|B,2D2G2 B4D2')
const snow=part('salt','C G/B Am G F Em Dm:G7 C',
 'G6~r2E2G2| B4~r2 G3D2G| A3c2e c4A2 |G8~r4 | c3A2F c3A2F | B3G2E B3G2E | F3DA2 G3DB,2| C9~r3')
export const winter=track('Snowfall in Whitehall',92,4,[],[ice,frost,snow],.8)

const sail=part('wings','C D/C G/B C/E F Em Dm G7',
 'G4^c2e2 g6~e2|d4A4 F+4r2A2| B3G A2B2 d4~B2G2 | E4.G2c2 e4r4| A4^c2f2 g4f2e2| d3BG2E2 B4G4| F3EF2A2 c3dA2F2|G8~ r2D2G2B2',
 'E4G2c2 e6c2 | A4F+4 D2F+2A2d2 | G3D E2G2 B4G2D2| C4.E2G2 c2G2E2C2|F4A2c2 e4d2c2| B3GD2B,2 E4D4| D3CD2F2 A3BF2D2| D2B,2D2G2 B4G2D2')
const air=part('bridge','Am G/B C D7 F C/G Gs G',
 'A3B c4 e3g e2c2 | B3c d4 g3d B2G2| E2G2c2d2 e4~c2G2| A6~d2 f+4~r4 |f6e2 c3A F2A2|e4d2c2 G4E2G2 | A3cD2G2 c4~d2c2|B6G2 D4r4')
const sky=part('wings','C D/C G/B Am D/F+ Fm C:G7 C',
 'G4^c2e2 g6~e2|d4A4 F+4r2A2| B3G A2B2 d4~B2G2| A4.c2e2 a4~r4| f+4d2A2 F+4A2d2 |f3d c2A-2 F4A-2c2 | e2.g2e2c2 d2.f2B2G2 |c12~ r4')
export const reach=track('An Island of Sky',130,3,[],[sail,air,sky],.836)

const court=part('march','Dm Dm/C B- A7 Gm Dm/F Es:E7 A7',
 'D3!F A2D2 F4~r2D2 | c4A3F D2.F2G2A2 | B-3AF2D2 B-,4D2F2| E6~r2 C+4E4| G3!B- d2G2 B-4~r2G2 |A3dF2A2 D2.F2A2d2| B3A E2A2 G+4E4| A6~r2 E2GE C+2E2')
const halls=part('lamp','Dm A7 B- F/A Gm Dm/F B- A7',
 'd6A2 F2.A2c2d2 |e4~c+4 A4r4 |d3c B-2F2 D3FB-2d2 | c6~r2 F2G2A2c2 | B-6G2 D3GA2B-2|A4F2D2 A,4.r4| B-,2D2F2B-2 d4B-2F2| E4^C+2E2 A6r2')
const throne=part('climb','Dm Dm/C B- A7 Gm B- A7 Dm',
 'D3!FA2D2 F4~r2D2 | c4A3F D2.F2G2A2|B-4d3c B-2.F2D2F2 | E6~r2 C+4E4 | G3!B-d2G2 B-4~r2G2 | d3fB-2d2 F2.B-2d2f2 | e3dc+2A2 G2.E2A2c+2 |d8~r2A2F2E2',
 'A,3DF2A,2 D4r2A,2| A4F3D A,2.D2E2F2|F4B-3A F2.D2B-,2D2| A,2C+2E2G2 A2G2E4 |D3GB-2D2 G4r2D2| F3dF2B-2 D2.F2B-2d2 | A3GE2C+2 E2.C+2E2A2 |F2D2A,2D2 F4D4')
export const crown=track('The Unquiet Court',118,1,[],[court,halls,throne],.844)

