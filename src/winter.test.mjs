import test from 'node:test'
import assert from 'node:assert/strict'
import {winterScene} from './winter.mjs'
test('Winter keeps running when the keyboard opens and closes',()=>{
 const events={},sizes={},gifts=[],frames=new Map()
 let i=0,scrolls=0
 const viewport={height:800,scale:1,offsetTop:0,addEventListener(k,f){events[k]=f}}
 const scene={querySelector:s=>({'canvas':{getContext:()=>null},'.parcels':{append:g=>gifts.push(g)}}[s])}
 Object.assign(globalThis,{
   innerWidth:390,innerHeight:800,devicePixelRatio:1,
   localStorage:{getItem:()=>null},window:{visualViewport:viewport,addEventListener(){}},
   matchMedia:()=>({matches:false}),cancelAnimationFrame:id=>frames.delete(id),
   requestAnimationFrame:f=>{frames.set(++i,f);return i},
   document:{addEventListener(){},body:{append(){},style:{setProperty:(k,v)=>sizes[k]=v},classList:{toggle(){}}},
   activeElement:{matches:()=>true,scrollIntoView:()=>scrolls++},
   createElement:k=>k==='div'?scene:{style:{},classList:{toggle(){}},setAttribute(){}}}
 })
 winterScene({initial:true,t:s=>s})
 for(let tick=1;tick<=90;tick++){const next=frames.get(i);frames.delete(i);next(tick*100)}
 const gift=gifts[0]
 viewport.height=380;events.resize()
 assert.equal(sizes['--keyboard'],'420px')
 assert.equal(scene.hidden,false)
 assert.equal(scrolls,1)
 for(let tick=91;tick<=410;tick++){
   const next=frames.get(i);frames.delete(i);next(tick*100)
 }
 assert.equal(gifts.length,4)
 assert.ok(gifts.every(g=>!g.disabled))
 viewport.height=800;events.resize()
 assert.equal(gifts[0],gift)
 assert.equal(sizes['--keyboard'],'0px')
 assert.equal(frames.size,1)
})
