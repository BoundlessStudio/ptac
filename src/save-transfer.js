import {base64,digest,maxEnvelope,saveLinkPath} from './save-link-format.js'
import {encodeSave,maxSaveBytes,restoreSave} from './saves.js'

const utf=new TextEncoder()
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const linkPattern=/^#save=([A-Za-z0-9_-]{43})$/
const unavailable='Couldn’t reach the transfer service. Check your connection and try again.'
const invalid='This copy couldn’t be verified as a compatible Kanto save. Your slots are unchanged.'
const large='This save is too large to share by link. Use Export to keep a file backup.'
export const linkToken=hash=>linkPattern.exec(hash)?.[1]
export const cleanCode=value=>value.replace(/[\s-]/g,'')
export const sharingSupported=()=>/^https?:$/.test(globalThis.location?.protocol)&&!!globalThis.crypto?.subtle&&
 typeof CompressionStream==='function'&&typeof DecompressionStream==='function'

function transferCode(){
 let n
 do{n=crypto.getRandomValues(new Uint32Array(1))[0]}while(n>=4294000000)
 return String(n%1000000).padStart(6,'0')
}

// A random 256-bit link identifier stays in the fragment. Derive separate
// access and encryption keys from it and the code. Neither input, nor the
// decryption key, goes to the server.
async function credentials(token,code){
 if(!linkToken('#save='+token)||!/^\d{6}$/.test(code))throw Error('Enter the six-digit transfer code.')
 const material=await crypto.subtle.importKey('raw',utf.encode(token),'HKDF',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:utf.encode('ptac-save-v1'),info:utf.encode(code)},material,512)
 const key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt'])
 return {key,access:{id:await digest(token),proof:base64(new Uint8Array(bits,32))}}
}

async function request(action,data,signal){
 const controller=new AbortController()
 const cancel=()=>controller.abort()
 if(signal?.aborted)cancel()
 signal?.addEventListener('abort',cancel,{once:true})
 const timer=setTimeout(cancel,20000)
 let response,body
 try{
  response=await fetch(saveLinkPath+action,{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal,
   credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'
  })
  body=await response.json()
 }catch{throw Error(unavailable)}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
 if(response.status===410)throw Error('This link expired, was removed or ran out of attempts. Create a new link on the original device.')
 if(response.status===403&&body?.remaining)throw Error('Incorrect code. '+body.remaining+' attempt'+(body.remaining===1?'':'s')+' left.')
 if(response.status===429)throw Error('Too many links created. Try again in 15 minutes or use Export.')
 if(response.status===413)throw Error(large)
 if(!response.ok)throw Error(unavailable)
 return body
}

async function unpack(data){
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
 const decoder=new TextDecoder('utf-8',{fatal:true})
 const reader=stream.getReader()
 let size=0,text=''
 for(;;){
  const {value,done}=await reader.read()
  if(done)break
  size+=value.length
  if(size>maxSaveBytes){await reader.cancel();throw Error(invalid)}
  text+=decoder.decode(value,{stream:true})
 }
 const save=restoreSave(JSON.parse(text+decoder.decode()))
 if(!save||!encodeSave(save))throw Error(invalid)
 return save
}

export async function createTransfer(save,signal){
 const wire=encodeSave(save)
 if(!wire)throw Error('This save couldn’t be verified. Your local save is unchanged.')
 const token=base64(random(32)).slice(0,-1).replaceAll('+','-').replaceAll('/','_')
 const code=transferCode()
 const {key,access}=await credentials(token,code)
 const compressed=await new Response(new Blob([wire]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
 if(compressed.byteLength>1024*1024)throw Error(large)
 const iv=random(12)
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,compressed)
 const envelope=new Uint8Array(12+cipher.byteLength)
 envelope.set(iv);envelope.set(new Uint8Array(cipher),12)
 const {expires}=await request('',{...access,payload:base64(envelope)},signal)
 if(!Number.isSafeInteger(expires))throw Error(unavailable)
 const link=new URL(location.pathname,location.origin)
 link.hash='save='+token
 return {link:link.href,code,expires,access}
}

export async function openTransfer(token,code,signal){
 const {key,access}=await credentials(token,cleanCode(code))
 const {payload}=await request('/open',access,signal)
 try{
  if(typeof payload!=='string'||payload.length>maxEnvelope)throw Error(invalid)
  const data=bytes(payload)
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12)},key,data.subarray(12))
  return {save:await unpack(clear),access}
 }catch{throw Error(invalid)}
}
export const removeTransfer=(access,signal)=>request('/remove',access,signal)
