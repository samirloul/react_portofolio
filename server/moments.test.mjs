import test from 'node:test'
import assert from 'node:assert/strict'
import {service} from './bears.mjs'
import {card} from './card.mjs'
import {season,period,welcome} from '../src/moments.mjs'
import {mkdtemp,rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

test('Greetings and automatic seasons',()=>{
 assert.deepEqual([4,5,11,12,17,18,21,22].map(period),[3,0,0,1,1,2,2,3])
 for(const [month,label] of [[0,'winter'],[3,'spring'],[6,'summer'],[9,'autumn']]){
   assert.equal(season(new Date(2026,month,12)),label)
 }
 const dates=Array.from({length:365},(_,day)=>season(new Date(2026,0,1+day)))
 assert.ok(dates.includes('eid')&&dates.includes('ramadan'))
 assert.doesNotMatch(welcome(s=>s),/<select/)
 assert.match(welcome(s=>s.split('|')[2],'eid'),/عيد مبارك/)
})
test('Hug sharing, preview privacy, reply, disabling, deletion',async t=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'bear-hug-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const run=service({dir})
 const create={action:'create',kind:'hug',name:'A"><script>bad',to:'RECIPIENT',letter:'PERSONAL'}
 for(const invalid of [{to:''},{letter:' '},{letter:'a'.repeat(601)},{picks:[]}]){
   await assert.rejects(run({...create,...invalid}))
 }
 const owner=await run(create),{id}=owner
 const play={id,action:'play'}
 assert.equal((await run(play)).letter,create.letter)
 await run({action:'send',id,answers:[],name:'recipient',message:'REPLY'})
 assert.equal((await run(play)).rows,undefined)
 assert.equal((await run({...owner,action:'manage'})).rows[0].message,'REPLY')
 for(const lang of ['nl','en','ar']){
   const html=await card(run,'https://example.com',lang,id)
   assert.ok(html.includes('https://example.com/games#play/'+id))
   assert.ok(html.includes('og:image'))
   for(const secret of ['REPLY','PERSONAL','RECIPIENT',owner.secret,'<script>bad'])assert.ok(!html.includes(secret))
 }
 await run({...owner,action:'toggle'})
 assert.equal((await run(play)).letter,undefined)
 await run({...owner,action:'delete'})
 await assert.rejects(card(run,'https://example.com','nl',id))
})
