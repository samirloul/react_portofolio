import test from 'node:test'
import assert from 'node:assert/strict'
import {cinema,bindCinema} from './cinema.mjs'
import {access} from 'node:fs/promises'

globalThis.matchMedia=()=>({matches:false})
for(const language of [0,1,2])test('Cinema controls and playlist, locale '+language,async()=>{
 const t=label=>label.split('|')[language]
 const {feature,strip}=cinema(t)
 const nodes=Object.fromEntries([...((feature+strip).matchAll(/id="([^"]+)"/g))].map(m=>['#'+m[1],{}]))
 const $=key=>nodes[key],box=$('#theatre'),video=$('#film')
 let music=true
 Object.assign(box,{showModal(){this.open=true},close(){this.open=false;this.onclose?.()}})
 Object.assign(video,{play:async()=>{},pause(){},removeAttribute(k){delete this[k]},load(){}})
 const opening=$('#opening'),attempts=[]
 Object.assign(opening,{ended:false,pause(){this.paused=true},async play(){
   attempts.push(this.muted)
   if(language===2&&!this.muted)throw Object.assign(new Error(),{name:'NotAllowedError'})
   this.paused=false
 }})
 assert.doesNotMatch(strip,/Luna|film0|reel6/)
 const dispose=bindCinema({$,t,mute:()=>language===1,syncMusic:()=>{music=!box.open}})
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(attempts,[[false],[true],[false,true]][language])
 if(language===2){
   assert.equal($('#listen').hidden,false)
   $('#listen').onclick()
   assert.equal(opening.muted,false)
 }
 $('#reel0').onclick()
 assert.equal(opening.paused,true)
 assert.equal(music,false)
 assert.equal(video.muted,language===1)
 assert.equal(video.src,'/cinema/film1.mp4')
 video.onended()
 assert.equal(video.src,'/cinema/film1.mp4')
 $('#prevFilm').onclick()
 assert.equal(video.src,'/cinema/film2.mp4')
 $('#nextFilm').onclick()
 $('#leaveFilm').onclick()
 assert.equal(music,true)
 assert.equal(video.src,undefined)
 $('#marathon').onclick()
 const seen=new Set()
 for(let i=0;i<6;i++){
   seen.add(video.src)
   assert.ok($('#filmTitle').textContent)
   await access(new URL('../public'+video.src,import.meta.url))
   await access(new URL('../public'+video.poster,import.meta.url))
   video.onended()
 }
 assert.equal(seen.size,6)
 assert.equal(video.src,'/cinema/film2.mp4')
 for(let i=0;i<6;i++){
   $('#reel'+i).onclick()
   assert.equal(video.src,[...seen][i])
 }
 dispose()
 assert.equal(box.open,false)
 assert.equal(video.src,undefined)
})
