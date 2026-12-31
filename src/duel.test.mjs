import test from 'node:test'
import assert from 'node:assert/strict'
import {board,parseChallenge,startDuel} from './duel.mjs'
test('Duel challenge produces identical boards with exactly two of each photo',()=>{
 for(const seed of [0,734,999999999])for(const count of [4,6,8])for(const pack of [0,1,2]){
   const challenge=parseChallenge([seed,pack,count,23].join('-'))
   const cards=board(seed,pack,count)
   assert.deepEqual(cards,board(challenge.seed,challenge.pack,challenge.count))
   assert.equal(new Set(cards).size,count)
   for(const id of cards)assert.equal(cards.filter(x=>x===id).length,2)
 }
})
test('malformed challenges fall back to a normal round',()=>{
 for(const code of ['-1-2-4-7','1-2-8-4','1-3-4-7','1-2-9-9','1-1-4-9/'])assert.equal(parseChallenge(code),null)
})

test('solo duel plays to completion and challenges the next player on the identical board',t=>{
 const nodes={}
 let shared,markup
 globalThis.document={querySelector:s=>nodes[s]}
 globalThis.localStorage={}
 t.after(()=>{delete globalThis.document;delete globalThis.localStorage})
 const ui={
   screen:s=>{markup=s;for(const m of s.matchAll(/id="([^"]+)"/g))nodes['#'+m[1]]={isConnected:true,classList:{add(){},remove(){}},setAttribute(){}}
     nodes['.duelScore']={}},
   t:s=>s.split('|')[0],button:id=>'<button id="'+id+'"></button>',click:(s,f)=>{nodes[s].onclick=f},
   tile:n=>'<img data-value="'+n+'">',video:()=>'',notes(){},celebrate(){},base:'https://example.test/games',share:url=>{shared=url}
 }
 t.mock.method(globalThis,'setTimeout',fn=>fn())
 startDuel(ui,'72-2-4-10')
 nodes['#solo'].onclick()
 const ids=board(72,2,4)
 for(const id of new Set(ids)){
   nodes['#flip'+ids.indexOf(id)].onclick()
   nodes['#flip'+ids.lastIndexOf(id)].onclick()
 }
 assert.match(markup,/Je wint/)
 nodes['#duelShare'].onclick()
 assert.equal(shared,'https://example.test/games#new/duel/72-2-4-4')
})
