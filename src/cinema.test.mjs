import test from 'node:test'
import assert from 'node:assert/strict'
import {cinema,bindCinema} from './cinema.mjs'
import {access} from 'node:fs/promises'

for(const language of [0,1,2])test('Cinema controls and playlist, locale '+language,async()=>{
 const t=label=>label.split('|')[language]
 const {feature,strip}=cinema(t)
 const nodes=Object.fromEntries([...((feature+strip).matchAll(/id="([^"]+)"/g))].map(m=>['#'+m[1],{}]))
 const $=key=>nodes[key],box=$('#theatre'),video=$('#film')
 let music=true
 Object.assign(box,{showModal(){this.open=true},close(){this.open=false;this.onclose?.()}})
 Object.assign(video,{play:async()=>{},pause(){},removeAttribute(k){delete this[k]},load(){}})
 const dispose=bindCinema({$,t,mute:()=>language===1,syncMusic:()=>{music=!box.open}})
 $('#premiere').onclick()
 assert.equal(music,false)
 assert.equal(video.muted,language===1)
 assert.equal(video.src,'/cinema/film1.mp4')
 video.onended()
 assert.equal(video.src,'/cinema/film1.mp4')
 $('#prevFilm').onclick()
 assert.equal(video.src,'/cinema/film0.mp4')
 $('#nextFilm').onclick()
 $('#leaveFilm').onclick()
 assert.equal(music,true)
 assert.equal(video.src,undefined)
 $('#marathon').onclick()
 const seen=new Set()
 for(let i=0;i<7;i++){
   seen.add(video.src)
   assert.ok($('#filmTitle').textContent)
   await access(new URL('../public'+video.src,import.meta.url))
   await access(new URL('../public'+video.poster,import.meta.url))
   video.onended()
 }
 assert.equal(seen.size,7)
 assert.equal(video.src,'/cinema/film0.mp4')
 for(let i=0;i<7;i++){
   $('#reel'+i).onclick()
   assert.equal(video.src,[...seen][i])
 }
 dispose()
 assert.equal(box.open,false)
 assert.equal(video.src,undefined)
})
