// The supplied stereo listening versions retain their complete endings.
// Update the Kanto catalogue, embedded covers and ID3 titles without transcoding.
import {studioTitle} from './studio.mjs'
import {sleeves} from './record-sleeves.mjs'
import {albumName,listName,audioBytes,tagAlbum} from './album-tags.mjs'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {zipSync,unzipSync} from 'fflate'
import {recordings,rate} from '../src/music/recordings.js'

const root=fileURLToPath(new URL('../',import.meta.url))
const source=resolve(process.argv[2]||resolve(root,'../pokemon-music'))
const archive=resolve(root,'release/Pokemon-Tactics-Soundtrack.zip')
for(const dir of ['release','preview'])mkdirSync(resolve(root,dir),{recursive:true})
const playlist=['#EXTM3U','#PLAYLIST:'+albumName]
const entries=readFileSync(resolve(source,'All Tracks.m3u8'),'utf8').split(/\r?\n/).filter(line=>line.endsWith('.mp3'))
const byTitle=new Map(Object.entries(recordings).filter(([key])=>!['showdown','encore'].includes(key)).map(([key,t])=>[studioTitle(key,t.title),key]))
assert.equal(entries.length,35)
const files={},previews={route209:'opening',wild:'wild',finale:'finale'}
const put=(key,bytes)=>{files[key]=[bytes,{level:0,mtime:new Date(2026,0,1)}]}
const takes=[]
let total=0
for(const path of entries){
 assert.match(path,/^(Album\/\d\d - [^/\\]+|Route 209 - (Daylight|After Dark))\.mp3$/)
 const src=resolve(source,path)
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_entries','format=duration:format_tags:stream=codec_name,channels,sample_rate',src],{windowsHide:true}))
 const {title}=probe.format.tags,key=byTitle.get(title)
 assert.ok(key,'Unexpected or repeated album track '+title)
 byTitle.delete(title)
 assert.ok(probe.streams.some(s=>s.codec_name==='mp3'&&s.channels===2&&s.sample_rate==='44100'))
 const duration=recordings[key].frames/rate
 assert.ok(Math.abs(Number(probe.format.duration)-duration)<.1,title+' length')
 execFileSync('ffmpeg',['-v','error','-xerror','-i',src,'-map','0:a','-f','null','-'],{windowsHide:true})
 takes.push({key,src,tags:probe.format.tags,title:recordings[key].title,duration})
}
assert.equal(byTitle.size,0)
const art=await sleeves(takes.map(t=>[t.key,t.title]))
for(const [i,{src,key,tags,title,duration}] of takes.entries()){
 const original=readFileSync(src),bytes=tagAlbum(original,tags,title,i+1,takes.length,art[key])
 assert.ok(audioBytes(bytes).equals(audioBytes(original)),title+' altered audio')
 const name=String(i+1).padStart(2,'0')+' - '+title+'.mp3'
 assert.doesNotMatch(name,/[\/:*?"<>|]/)
 assert.ok(!files[name])
 put(name,bytes)
 playlist.push('#EXTINF:'+Math.round(duration)+','+title,name)
 if(previews[key])writeFileSync(resolve(root,'preview/'+previews[key]+'-theme.mp3'),bytes)
 total+=duration
 console.log(title,duration.toFixed(2))
}
put(listName,Buffer.from(playlist.join('\n')+'\n'))
writeFileSync(archive,zipSync(files))
const bytes=readFileSync(archive),copy=unzipSync(bytes)
assert.equal(Object.keys(copy).length,entries.length+1)
for(const [name,[expected]] of Object.entries(files))assert.ok(Buffer.from(copy[name]).equals(expected),name)
const sha=createHash('sha256').update(bytes).digest('hex')
writeFileSync(archive+'.sha256',sha+'  '+basename(archive)+'\n')
console.log(entries.length+' tracks. Stereo audio, titles, lengths, decoding and ZIP verified.',Math.floor(total/60)+':'+String(Math.floor(total%60)).padStart(2,'0'),(bytes.length/1048576).toFixed(1)+' MiB',sha)

