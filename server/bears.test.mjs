import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {service} from './bears.mjs'
import {sets} from '../src/questions.mjs'
const name='Samir',answers=[0,1,0,1,0]
async function setup(t){
 const dir=await mkdtemp(path.join(os.tmpdir(),'bears-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 let now=1000
 const start=()=>service({dir,clock:()=>now})
 return {run:start(),start,open:()=>{now=2000}}
}
for(const kind of ['quiz','flags','match','vote','birthday','stars','letter','pet']){
 test(kind,async t=>{
 const {run,start,open}=await setup(t)
 const size=sets[kind]?5:0
 const game=await run({action:'create',kind,name,answers,size,names:['A','B'],unlock:2000,letter:'SECRET'})
 const play={action:'play',id:game.id},manage={action:'manage',...game}
 const send={action:'send',id:game.id,name:'Friend',answers:answers.slice(0,size),message:'PRIVATE',player:'user'}
 assert.equal((await run(play)).key,undefined)
 await assert.rejects(run({...manage,secret:'wrong'}),/denied/)
 if(kind==='letter'){
 assert.equal((await run(play)).letter,undefined)
 await assert.rejects(run(send),/locked/)
 open()
 assert.equal((await run(play)).letter,'SECRET')
 }
 const result=await run(send)
 if(size&&kind!=='vote')assert.equal(result.score,5)
 if(kind==='pet')await assert.rejects(run(send),/today/)
 if(['stars','birthday'].includes(kind)){
 const g=await run(manage)
 assert.equal(g.count,1)
 assert.equal(g.rows,undefined)
 assert.equal(JSON.stringify(g).includes('PRIVATE'),false)
 open()
 }
 assert.equal((await run({...play,...game})).rows,undefined)
 const row=(await start()(manage)).rows[0]
 assert.equal(row.message,'PRIVATE')
 await run({...game,action:'toggle'})
 await assert.rejects(run(send),/closed/)
 await run({...game,action:'remove',row:row.id})
 assert.equal((await run(manage)).count,0)
 await run({...game,action:'delete'})
 await assert.rejects(run(play),/missing/)
 })
}
test('concurrency, countdown and validation',async t=>{
 const {run}=await setup(t)
 await assert.rejects(run({action:'create',kind:'birthday',name,unlock:999}),/time/)
 const game=await run({action:'create',name,kind:'quiz',answers,size:5})
 const send={action:'send',id:game.id,name,answers}
 await assert.rejects(run({...send,answers:[0,1,2,3,4]}),/invalid/)
 await Promise.all(Array.from({length:10},()=>run(send)))
 assert.equal((await run({...game,action:'manage'})).count,10)
 await assert.rejects(service({})({action:'create',kind:'stars',name}),/storage/)
})
test('40 multilingual prompts',()=>{
 for(const qs of Object.values(sets)){
 assert.equal(qs.length,10)
 for(const q of qs)assert.equal(q.split(';')[0].split('|').length,3)
 }
})
