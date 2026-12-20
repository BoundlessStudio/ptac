// Check the actual ZIP, decoded MP3s and embedded artwork, not just
// the catalogue. The optional studio folder is never part of a release.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
import {recordings} from '../src/music/recordings.js'
import {studioTitle} from '../tools/studio.mjs'
import {albumName,listName} from '../tools/album-tags.mjs'

const root=resolve(process.argv[2]||'../pokemon-music')
const dest=resolve('.work/kanto/album')
mkdirSync(dest,{recursive:true})
const base='release/Pokemon-Tactics-Soundtrack.zip'
const bytes=readFileSync(base),files=unzipSync(bytes)
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(readFileSync(base+'.sha256','utf8').split(' ')[0],hash(bytes))
assert.equal(Object.keys(files).length,36)
const list=Buffer.from(files[listName]).toString('utf8').trim().split(/\r?\n/)
assert.deepEqual(list.splice(0,2),['#EXTM3U','#PLAYLIST:'+albumName])
assert.equal(list.length,70)
assert.doesNotMatch(list.join(' '),/Legends of the Wild|Worldheart|Redspire|Ember Island|Saltglass|Lantern Fen|Hollow Crown|Empty Throne|Keeper Wakes/i)
const pending=new Map(Object.entries(recordings).filter(([id])=>!['encore','showdown'].includes(id)).map(([id,t])=>[studioTitle(id,t.title),id]))
const masters=readFileSync(resolve(root,'All Tracks.m3u8'),'utf8').split(/\r?\n/).filter(s=>s.endsWith('.mp3'))
const run=(cmd,args)=>execFileSync(cmd,['-v','error',...args],{windowsHide:true,encoding:'utf8'})
const probe=src=>JSON.parse(run('ffprobe',['-of','json','-show_entries','format=duration:format_tags:stream=codec_name,sample_rate,channels,width,height',src]))
const covers=new Set()
for(const [i,track] of masters.entries()){
 const src=resolve(root,track)
 const ref=probe(src),k=pending.get(ref.format.tags.title)
 assert.ok(k,track)
 pending.delete(ref.format.tags.title)
 const title=recordings[k].title
 const file=String(i+1).padStart(2,'0')+' - '+title+'.mp3'
 assert.equal(list[2*i+1],file)
 assert.equal(list[2*i],'#EXTINF:'+Math.round(recordings[k].frames/44100)+','+title)
 const copy=resolve(dest,file)
 const mp3=Buffer.from(files[file])
 writeFileSync(copy,mp3)
 const {format,streams}=probe(copy)
 assert.equal(format.tags.title,title)
 assert.equal(format.tags.album,albumName)
 assert.equal(format.tags.track,i+1+'/35')
 assert.equal(format.duration,ref.format.duration)
 for(const tag of ['artist','composer','genre','copyright'])assert.equal(format.tags[tag],ref.format.tags[tag])
 const audio=streams.find(s=>s.codec_name==='mp3')
 assert.equal(audio.channels,2)
 assert.equal(audio.sample_rate,'44100')
 const image=streams.find(s=>s.codec_name==='mjpeg')
 assert.equal(image.width,960)
 assert.equal(image.height,960)
 const imageHash=run('ffmpeg',['-i',copy,'-map','0:v','-c','copy','-f','hash','-']).trim()
 covers.add(imageHash)
 const source=readFileSync(src)
 // Independent bitstream comparison. These studio MP3s all have ID3v2.
 const pos=source.subarray(6,10).reduce((n,b)=>128*n+b,0)+10
 assert.equal(source.toString('ascii',0,3),'ID3')
 assert.ok(mp3.subarray(pos-source.length).equals(source.subarray(pos)),title)
 run('ffmpeg',['-xerror','-i',copy,'-map','0:a','-map','0:v','-f','null','-'])
 const preview={route209:'opening',wild:'wild',finale:'finale'}[k]
 if(preview)assert.ok(mp3.equals(readFileSync('preview/'+preview+'-theme.mp3')))
}
assert.equal(pending.size,0)
assert.equal(covers.size,35)
console.log('Verified 35 unique embedded Kanto sleeves, full-length stereo recordings, original MPEG bytes, credits, titles, order, previews, checksum and M3U8.')
