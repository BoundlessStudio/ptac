// An OS camera hands Safari the decoded URL. Make that URL from the same
// square printed on the card, then decode its pixels alone, without the
// PNG text chunk, server or trainer storage.
import assert from 'node:assert/strict'
import jsQR from 'jsqr'
import {newChallenge,applyFormat} from '../src/community/design.js'
import {publishable,openCard} from '../src/community/match.js'
import {drawQR,qrBox} from '../src/community/png.js'
import {viridian} from './kanto-path.mjs'

export function scannedGym(){
 const c=viridian(25)
 c.box[0].nickname='Waffles'
 const card=applyFormat(newChallenge(c),'Gym')
 card.name='Storm Gym';card.badge.name='Storm'
 const url=publishable(card),{size}=qrBox
 const rgba=new Uint8ClampedArray(size*size*4)
 const ctx={
  set fillStyle(value){
   let color=value.slice(1)
   if(color.length===3)color=[...color].map(v=>v+v).join('')
   assert.match(color,/^[a-f0-9]{6}$/i)
   this.paint=[...Buffer.from(color,'hex'),255]
  },
  fillRect(x,y,w,h){
   assert.ok(x>=0&&y>=0&&x+w<=size&&y+h<=size)
   for(let r=y;r<y+h;r++)for(let i=x;i<x+w;i++)rgba.set(this.paint,4*(r*size+i))
  }
 }
 drawQR(ctx,url,0,0,size)
 const result=jsQR(rgba,size,size,{inversionAttempts:'dontInvert'})
 assert.equal(result?.data,url,'Printed QR alone must recover the full invitation')
 const opened=openCard(result.data)
 assert.equal(opened.card.name,'Storm Gym')
 assert.equal(opened.card.badge.name,'Storm')
 assert.equal(opened.card.author,c.trainer.name)
 assert.ok(!JSON.stringify(opened).includes('Waffles'),'A partner nickname was shared')
 const hash=new URL(result.data).hash
 assert.match(hash,/^#c=.+/)
 return hash
}
