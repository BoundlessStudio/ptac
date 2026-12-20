// Replace only the ID3v2 block. Leave every MPEG frame, Xing seek table,
// encoder delay, end padding and the artist's source files untouched.
import assert from 'node:assert/strict'

export const albumName='Pokémon Tactics — The Kanto Journey'
export const listName='The Kanto Journey.m3u8'
export function audioBytes(bytes){
 if(bytes.toString('ascii',0,3)!=='ID3')return bytes
 const size=bytes.subarray(6,10).reduce((a,b)=>a*128+b,0)
 const offset=10+size+(bytes[3]===4&&(bytes[5]&16)?10:0)
 assert.ok(offset<bytes.length-1&&bytes[offset]===255&&(bytes[offset+1]&224)===224,'Expected an MPEG frame after ID3')
 return bytes.subarray(offset)
}
const field=(name,data)=>{
 const header=Buffer.alloc(10)
 header.write(name)
 header.writeUInt32BE(data.length,4)
 return Buffer.concat([header,data])
}
export function tagAlbum(bytes,tags,title,track,total,cover){
 const text={TIT2:title,TPE1:tags.artist,TCOM:tags.composer,TALB:albumName,TPE2:'Pokémon Tactics',
  TRCK:track+'/'+total,TCON:tags.genre,TCOP:tags.copyright}
 const frames=Object.entries(text).filter(([,value])=>!!value).map(([key,value])=>
  field(key,Buffer.concat([Buffer.from([1,255,254]),Buffer.from(value,'utf16le')]))
 )
 frames.push(field('APIC',Buffer.concat([Buffer.from('\x00image/jpeg\x00\x03\x00','latin1'),cover])))
 const payload=Buffer.concat(frames)
 assert.ok(payload.length<1<<28)
 const sizes=[21,14,7,0].map(n=>(payload.length>>>n)&127)
 return Buffer.concat([Buffer.from([73,68,51,3,0,0,...sizes]),payload,audioBytes(bytes)])
}
