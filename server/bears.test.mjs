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
for(const kind of ['day','quiz','winter','flags','match','vote','birthday','stars','letter','pet']){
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
 const row=(await start()(manage)).rows.at(-1)
 assert.equal(row.message,'PRIVATE')
 await run({...game,action:'toggle'})
 await assert.rejects(run(send),/closed/)
 await run({...game,action:'remove',row:row.id})
 assert.equal((await run(manage)).count,kind==='vote'?1:0)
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
test('90 multilingual prompts',()=>{
 for(const qs of Object.values(sets)){
 assert.equal(qs.length,qs===sets.winter||qs===sets.day?5:20)
 for(const q of qs)assert.equal(q.split(';')[0].split('|').length,3)
 }
})
test('shared question order, 20 answers, no private answers in the invite',async t=>{
 const {run}=await setup(t)
 const order=Array.from({length:20},(_,i)=>19-i)
 const b={action:'create',kind:'quiz',name,order,size:20,answers:order.map(i=>i%4)}
 const {id}=await run(b)
 const invite=await run({action:'play',id})
 assert.deepEqual(invite.order,order)
 assert.equal(invite.key,undefined)
 assert.equal((await run({action:'send',id,name,answers:b.answers})).score,20)
 await assert.rejects(run({...b,order:order.map(()=>0)}),/invalid/)
})
test('card selections are validated and letter choices cannot leak',async t=>{
 const {run}=await setup(t)
 const b={action:'create',kind:'birthday',name,picks:[3,2,1],unlock:2000}
 const {id}=await run(b)
 assert.deepEqual((await run({action:'play',id})).picks,b.picks)
 await assert.rejects(run({...b,picks:[0,0,3]}),/invalid/)
 const letter=await run({...b,kind:'letter',letter:'SECRET',picks:[2,0,1]})
 const view=await run({action:'play',id:letter.id})
 assert.equal(view.picks,undefined)
 assert.equal(view.letter,undefined)
})
test('Music gifts unlock separately and never include arbitrary URLs',async t=>{
 const {run,open}=await setup(t)
 const create={action:'create',kind:'birthday',name,unlock:2000,youtube:'https://youtu.be/AbC12345678?feature=shared'}
 const g=await run(create)
 const invite=await run({action:'play',id:g.id})
 assert.equal(invite.treat,undefined)
 const send={action:'send',id:g.id,name:'Luna',message:'Hi',answers:[],youtube:'https://music.youtube.com/watch?v=987654321AB&list=demo'}
 for(const url of ['https://youtube.com.example.org/watch?v=987654321AB','javascript:alert(1)','https://youtu.be/x']){
   await assert.rejects(run({...send,youtube:url}),/youtube/)
 }
 assert.equal((await run(send)).treat,'AbC12345678')
 const read={action:'manage',...g}
 assert.equal((await run(read)).rows,undefined)
 open()
 assert.equal((await run(read)).rows[0].track,'987654321AB')
})

test('day plans keep shared choices and alternate different ones',async t=>{
 const {run}=await setup(t)
 const b={action:'create',kind:'day',size:5,answers:[0,1,2,1,0],name}
 await assert.rejects(run({...b,order:[4,3,2,1,0]}),/invalid/)
 const game=await run(b)
 const reply=await run({action:'send',id:game.id,name:'Luna',answers:[3,1,3,3,2]})
 assert.deepEqual(reply.plan,[3,1,2,3,0])
 assert.equal(reply.score,1)
 assert.deepEqual((await run({...game,action:'manage'})).rows[0].plan,reply.plan)
 assert.equal((await run({...game,action:'play'})).plan,undefined)
})
