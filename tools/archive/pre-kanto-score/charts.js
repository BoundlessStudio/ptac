// Four voices, one line per part. C is middle C, c is an octave above.
// + / - raise or lower the preceding note, ' and , move by an octave.
// Lengths are in sixteenths. r rests. ! accents, . clips, ^ scoops, ~ holds.
// Write in C or its relative minor, then transpose the entire band at once.
// The two pulses trade the tune. Optional written answer / bass bars override
// the rhythm section. A colon in the harmony changes chord halfway through.
export const part=(style,harmony,tune,answer='',bass='',kit='')=>({style,harmony,tune,answer,bass,kit})
export const track=(title,bpm,key,intro,loop,volume=1)=>({title,bpm,key,intro,loop,volume})

// Pulse I, Pulse II, chord figure, wave bass, percussion, turnaround.
// Each digit of a figure picks a chord member. Dashes hold, dots rest.
// 'b' in the bass chooses the inversion. Chord members 3..5 are up an octave.
const band={
 call:   ['brass','square','1---2-1-|0---1-2-','b--b3-2-|b-2-3-2-','K..tS.tkK.k.S.tS','K..KStsSK.kKStss'],
 parade: ['brass','reed',  '1-2.3.2.|1.2.3-2.','b-2.b-3.|b-2.3.2.','K.h.S.htK.khS.th','K.h.S.tkK.k.SsSS'],
 river:  ['brass','reed',  '0-1-2-1-|..1.2.3.','b---2-3.|b-2.1-2.','K.t.s.thK.t.s.th','K.t.s.thK.tts.tt'],
 bridge: ['square','round','1---0-2-|1---0---','b---2---|3-2-1-2-','K.t.s.t.K.t.s.t.','K...s.t.K.ttssts'],
 rising: ['reed','bell',   '01232321|21232321','b--b3-2-|b-3.2-1.','K.h.S.thK.hhS.ht','K.h.S.htK.hkStss'],
 tale:   ['flute','bell',  '0-1-2-1-|0-1-2-3-','b-----2-|3---2---','k...t...k...t...','k...t...k.t.s.tt'],
 ripple: ['round','reed',  '0.1.2.3.|4.3.2.1.','b---2-3-|b-1-2-1-','k..t..t.k..t..t.','k.tt..t.k...s.tt'],
 ferry:  ['square','flute','..1.2.1.|..2.3.2.','b-2.3-2.|b-2.3-1.','K.t.s.ttK.t.s.t.','K.t.s.ttK.ttsstt'],
 stroll: ['reed','round',  '..2-..1.|..3-..2-','b-2.3.2.|b-2.b-1.','K.ths.thK.tks.th','K.ths.thK.kss.tt'],
 breeze: ['flute','square','..1.2.1.|..2.3.2.','b---2.3.|1-2.b-2.','k.t.s.ttk.t.s.t.','k.t.s.ttktt.ss.t'],
 salt:   ['square','bell', '0.1.2.|1.2.3.','b--2--|b--1-2','K.th.tk.tt.t','K.tt.tk.tsSt'],
 waltz:  ['flute','bell',  '..1.2.|..2.1.','b-----|2---1-','k..t..k..t..','k..t..k.tt.t'],
 lamp:   ['round','reed',  '0-2.1.2-|0-2.1.3-','b--b..2-|b--b3-2-','K..t..s.K..t..s.','K.tt..s.K..ts.ss'],
 climb:  ['square','brass','..0...1.|..2...3.','b-b.2-3.|b.3.2.1.','K.t.S.tkK.t.Skt.','K.t.S.tkK.kKStsS'],
 ember:  ['reed','square', '0.1.2..3|..2.1.2.','b..3..2.|b-2.3.2.','K.ht.kS.K.h.S.hk','K.ht.kS.K.kSSsss'],
 wings:  ['brass','flute', '0.1.2-3.|4-3.2.1.','b---2.b.|3---1.2.','K.h.s.htK.h.s.th','K.h.s.htK.tsS.tt'],
 camp:   ['square','reed', '0.1.20.1|.2.10.1.','b--.2.b.|b.1.2.3.','K.t.s.ttk.tts.t.','K.t.s.ttk.t.ssst'],
 rush:   ['reed','brass',  '02012102|12021232','b.b.3.bb|b.3.b.2.','K.hhSkhhK.hhSkhs','K.hKStshK.kKSssS'],
 wild:   ['square','reed', '0.2.1.2.|0.2.3.2.','b-b.3.bb|b.b.3.2.','K.hhS.htKkhhS.hh','K.hhSkhtK.kSStss'],
 fight:  ['brass','square','..3.2.1.|..2.3.2.','b.b.2.b.|3.b.2.1.','K.hhSkhhK.hKS.hh','K.hhS.hKK.hSS.ss'],
 race:   ['reed','square', '01231321|03212321','b--b3.b.|2.b.3.b.','K.hhS.thKkhhS.ht','K.hhS.ttK.kKStss'],
 trial:  ['brass','reed',  '0..12.01|2.1.3.2.','b.bb3.2.|b.bb3.bb','K.htS.kHK.htS.hh','K.hkStshK.kKStSS'],
 tower:  ['reed','brass',  '02130213|12031203','b.b.3.b.|b.3.2.1.','K.khS.hhK.hkS.th','K.khSkhhK.ksSsSS'],
 dragon: ['brass','square','0--12..1|0--12.3.','b..b2.b.|3.b.2.b.','K..KS.htKk.hS.kh','K..KS.htK.kkSssS'],
 march:  ['square','brass','1---2-1-|0--12-3-','b--.3.2.|b.2.3-2.','K.thS.thK.thS.tt','K.thS.thKkssS.tt'],
 tempest:['brass','reed',  '012032|102132','b..3.b|b.2.1.','KhkS.hh.kS.h','KkhS.sh.kkSs'],
 cavern: ['square','round','0--1.2|3--2.1','b--b..|3..2.b','K..S.tK.hS.t','K..S.tKksSst'],
 talon:  ['reed','square', '0.1.2.|3.2.1.','b.b3.b|b.b3.2','K.hS.hKhkS.t','KkhS.sKkhSss'],
 alarm:  ['reed','square', '02031201|30210213','b.bb3.bb|b.bb3.bb','KhhkS.hhKhhkS.th','KhhkStshKkSsStss'],
 sunset: ['flute','round', '0---1-2-|3---2-1-','b-------|2-----1-','k.......t.......','k.......t.....tt']
}
const pitches={C:0,D:2,E:4,F:5,G:7,A:9,B:11}
const pitch=(key,sign)=>pitches[key.toUpperCase()]+(sign==='+'?1:sign==='-'?-1:0)
function parseNotes(text){
 const notes=[],re=/([A-Ga-gr])([+-]?)([',]*)(\d*)([.!^~]?)/gy
 const value=text.replace(/\s/g,'')
 let i=0,tick=0
 while(i<value.length){
  const m=re.exec(value)
  if(!m)throw Error('Invalid note '+value.slice(i)+' in '+text)
  const [,letter,sign,octave,n,art]=m,len=n?Number(n):1
  if(letter!=='r'){
   const key=60+pitch(letter,sign)+(letter===letter.toLowerCase()?12:0)+
    12*(octave.split("'").length-octave.split(',').length)
   notes.push({tick,len,key,art})
  }
  tick+=len;i=re.lastIndex
 }
 return {notes,tick}
}
function harmony(label,shift){
 const re=/^([A-G])([+-]?)(m|o|s|a)?7?(?:\/([A-G])([+-]?))?$/
 const match=re.exec(label)
 if(!match)throw Error('Unrecognized chord '+label)
 const [,k,sign,mode,base,bSign]=match
 const root=pitch(k,sign),inversion=base?pitch(base,bSign):root
 const triad=mode==='o'?[0,3,6]:mode==='m'?[0,3,7]:mode==='s'?[0,5,7]:mode==='a'?[0,2,7]:[0,4,7]
 const keys=[...triad,...triad.map(n=>n+12)]
 const high=root+shift,low=inversion+shift
 const pulse=high+(high>5?48:60),bass=high+(high>10?24:high< -2?48:36)
 const b=low+(low>10?24:low< -2?48:36)
 return {upper:keys.map(n=>pulse+n),lower:keys.map(n=>bass+n),b}
}
function figure(code,changes,bar,bass){
 const halves=code.split('|'),notes=[]
 for(const side of [0,1]){
  const c=changes[side]||changes[0],phrase=halves[side]
  if(phrase.length!==bar/2)throw Error('Wrong pattern length '+code)
  for(let i=0;i<phrase.length;i++){
   const k=phrase[i]
   if(k==='.'||k==='-')continue
   let len=1
   while(phrase[i+len]==='-')len++
   const key=k==='b'?c.b:(bass?c.lower:c.upper)[+k]
   notes.push({tick:bar/2*side+i,len,key,art:i===0&&bass?'!':''})
  }
 }
 return notes
}
const split=s=>s?s.split('|').map(t=>t.trim()):[]
function compilePart(p,key,where){
 const {style,harmony:chords,tune,answer,bass,kit}=p
 const [a,b,pulse,wave,rhythm,fill]=band[style]
 const bars=chords.trim().split(/\s+/),lead=split(tune),reply=split(answer),line=split(bass),beat=split(kit)
 if(bars.length!==lead.length||[reply,line,beat].some(list=>list.length>bars.length))throw Error(where+' has '+bars.length+' chords, '+lead.length+' lead bars')
 return bars.map((word,i)=>{
  const changes=word.split(':').map(s=>harmony(s,key))
  const size=rhythm.length
  const drums=(beat[i]&&beat[i]!=='*'?beat[i]:i===bars.length-1?fill:rhythm).replaceAll(' ','')
  if(drums.length!==size||changes.length>2)throw Error('Invalid rhythm '+where+' '+word)
  const play=(s,pattern,low=false)=>{
   if(!s||s==='*')return figure(pattern,changes,size,low)
   if(s==='-')return []
   const {notes,tick}=parseNotes(s)
   if(tick!==size)throw Error(where+' #'+(i+1)+' expected '+size+' ticks, got '+tick+' for '+s)
   for(const n of notes)n.key+=key
   return notes
  }
  const bar={style,size,a,b,lead:play(lead[i]),reply:play(reply[i],pulse),bass:play(line[i],wave,true),drums}
  if(p.gain)bar.gain=p.gain
  if(p.band)bar.band={...p.band,i,roots:changes.map(c=>c.lower[0]),low:changes.map(c=>c.b)}
  return bar
 })
}
export function compile(t){
 const make=parts=>parts.flatMap((p,i)=>compilePart(p,t.key+(p.transpose||0),t.title+' '+p.style+' #'+(i+1)))
 const intro=make(t.intro),loop=make(t.loop)
 const bars=intro.concat(loop)
 if(!loop.length)throw Error('The loop is empty')
 return {title:t.title,bpm:t.bpm,volume:t.volume,bars,repeat:intro.length}
}

