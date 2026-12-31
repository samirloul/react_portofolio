import {test} from 'node:test'
import assert from 'node:assert/strict'
import {snowField} from './snow.mjs'
function scene(width=390){
 let state=42
 return snowField(width,844,()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296))
}
function run(s,seconds){
 for(let i=0;i<30*seconds;i++)s.step(1/30)
}
test('Empty bottom until the first impact, even on a new visit',()=>{
 const s=scene()
 s.step(0)
 assert.equal(s.boxes.length,0)
 assert.ok(s.depth.every(x=>x===0))
 run(s,3)
 assert.ok(s.depth.every(x=>x===0))
 s.flakes[0].z=1
 s.step(.05)
 assert.ok(s.depth.some(x=>x>0))
 assert.ok(s.depth.some(x=>x===0))
 assert.ok(scene().depth.every(x=>x===0))
})
for(const width of [390,1300]){
 test('Snow collects after landing at '+width+'px',()=>{
   const s=scene(width)
   run(s,7)
   const first=s.boxes.find(b=>b.slot===0)
   assert.ok(!first.landed)
   assert.ok(first.cap.every(x=>!x))
   run(s,55)
   const big=s.boxes.filter(b=>b.slot>=0)
   assert.equal(big.length,4)
   assert.ok(big.every(b=>b.landed&&b.cap.some(x=>x>0)))
   const little=s.boxes.filter(b=>b.slot<0)
   assert.ok(little.length>0&&little.length<s.flakes.length)
   assert.ok(little.every(b=>b.w<big[0].w))
   const base=first.base
   run(s,100)
   assert.equal(first.base,base)
   assert.ok(s.depth.every(x=>x>=0&&x<=34))
   assert.ok(first.cap.every(x=>x>=0&&x<=10))
   s.resize(480,600)
   s.step(0)
   assert.ok(s.depth.some(x=>x>0))
   assert.equal(s.boxes.filter(b=>b.slot>=0).length,4)
 })
}
test('Reduced motion provides all four main gifts without the fall',()=>{
 const s=scene()
 s.step(0,true)
 assert.equal(s.boxes.length,4)
 assert.ok(s.boxes.every(b=>b.landed))
})
