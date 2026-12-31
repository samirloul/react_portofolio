// Depth is measured upwards from the bottom. Keep the samples when the viewport changes.
export function snowField(initialWidth,initialHeight,random=Math.random){
 let width,height,depth=[],time=0,nextSmall=4,clock=0
 const flakes=[],boxes=[]
 const at=(x)=>Math.max(0,Math.min(depth.length-1,Math.floor(x/width*depth.length)))
 function resize(w,h){
   width=Math.max(1,w);height=Math.max(1,h)
   const size=Math.ceil(width/5)
   depth=Array.from({length:size},(_,i)=>depth[Math.floor(i*depth.length/size)]||0)
   const total=Math.min(300,Math.round(width/5)+26)
   flakes.length=Math.min(total,flakes.length)
   while(flakes.length<total){
     const r=.8+random()*2.2
     flakes.push({x:random(),z:height+random()*height*.96,r,speed:45+36*r,phase:random()*6.28})
   }
 }
 resize(initialWidth,initialHeight)
 function deposit(samples,index,amount,limit){
   const radius=samples===depth?4:2
   for(let j=Math.max(0,index-radius);j<=Math.min(samples.length-1,index+radius);j++){
     const delta=amount*(1-Math.abs(j-index)/(radius+1))
     const max=limit*(.88+.08*Math.sin(j*.13)+.04*Math.cos(j*.38))
     samples[j]+=delta*Math.max(0,1-samples[j]/max)
   }
 }
 function addBox(slot){
   const small=slot<0
   const size=small?12+random()*10:0
   let x=random()
   if(small){
     // A different depth plane from the four interactive parcels.
     let best=-1
     for(let i=0;i<20;i++){
       const candidate=.03+random()*.94
       const gap=Math.min(...boxes.map(b=>Math.abs(candidate*width-b.cx)-b.w/2))
       if(gap>best){best=gap;x=candidate}
     }
     if(best<size*.55)return
   }
   const b={slot,x,size,landed:false,base:0,start:time,phase:random()*6.28,cap:Array(small?6:14).fill(0)}
   boxes.push(b)
   layout(b)
 }
 function layout(b){
   const mini=b.slot<0,mobile=width<=600
   b.w=mini?b.size:mobile?44:54
   b.h=mini?b.size*.83:mobile?40:46
   const inset=width*.05+b.w/2
   const second=mobile?width*.24+b.w/2:inset+77
   const target=mini?width*b.x:[inset,width-inset,second,width-second][b.slot]
   const u=Math.min(1,(time-b.start)/(mini?6.8:3.1))
   b.cx=target+(1-u)*Math.sin(u*7+b.phase)*(mini?14:22)
   b.angle=(1-u)*Math.sin(u*8+b.phase)*.24
   if(!b.landed){
     const floor=depth[at(target)]
     b.base=floor+(height+35-floor)*(1-u**1.55)
     if(u>=1){b.landed=true;b.base=Math.max(0,floor-1);b.hit=time}
   }
   if(b.landed){
     const dt=time-b.hit
     b.base=Math.min(b.base,depth[at(target)]+1)
     b.angle=dt<.46?.08*Math.sin(dt*14)*(1-dt/.46):0
   }
   b.top=b.base+b.h+(mini?0:4)
 }
 function step(dt,still=false){
   time+=dt
   while(clock<4&&(still||time>=[6,11,17,23][clock]))addBox(clock++)
   if(still)for(const b of boxes)b.start=time-10
   if(!still&&time>=nextSmall&&boxes.length<Math.min(22,6+Math.floor(width/65))){
     addBox(-1)
     nextSmall=time+5+random()*6
   }
   for(const b of boxes)layout(b)
   if(still)return
   for(const f of flakes){
     f.x=(1+f.x+dt*(11*Math.sin(time*.6+f.phase)+8*Math.sin(time*.26))/width)%1
     const old=f.z
     f.z-=f.speed*dt
     if(f.z>100)continue
     const x=f.x*width
     let hit=false
     for(const b of boxes){
       if(!b.landed||Math.abs(x-b.cx)>b.w/2)continue
       const i=Math.min(b.cap.length-1,Math.floor(((x-b.cx)/b.w+.5)*b.cap.length))
       const surface=b.top+b.cap[i]
       if(old>=surface-.4&&f.z<=surface){
         deposit(b.cap,i,.35*f.r,b.slot<0?4:10)
         hit=true
         break
       }
     }
     if(!hit&&f.z<=depth[at(x)]){
       deposit(depth,at(x),f.r*.53,34)
       hit=true
     }
     if(hit){f.z=height+random()*12;f.x=random()}
   }
 }
 return {resize,step,boxes,flakes,get depth(){return depth},get width(){return width},get height(){return height}}
}

function ridge(ctx,samples,left,bottom,w,color){
 const dx=w/samples.length
 ctx.beginPath()
 ctx.moveTo(left,bottom)
 for(let i=0;i<samples.length;i++){
   const y=bottom-samples[i]
   ctx.quadraticCurveTo(left+(i+.5)*dx,y,left+(i+1)*dx,(y+bottom-(samples[i+1]??samples[i]))/2)
 }
 ctx.lineTo(left+w,bottom);ctx.closePath()
 ctx.fillStyle=color;ctx.fill()
}
const wrappers=['#ba4458','#277c70','#6a7fc1','#ce8a35','#956793']
function tiny(ctx,b,h){
 const w=b.w
 ctx.save();ctx.translate(b.cx,h-b.base);ctx.rotate(b.angle)
 ctx.globalAlpha=b.landed?.93:.72
 ctx.fillStyle=wrappers[Math.floor(b.phase*4)%wrappers.length]
 ctx.fillRect(-w*.5,-b.h,w,b.h)
 ctx.fillRect(-w*.56,-b.h,w*1.12,w*.19)
 ctx.fillStyle='#ffdf98'
 ctx.fillRect(-w*.09,-b.h,w*.18,b.h)
 ctx.lineWidth=1.5;ctx.strokeStyle='#ffdf98'
 for(const sign of [-1,1]){
   ctx.beginPath();ctx.ellipse(sign*w*.13,-b.h-w*.1,w*.15,w*.08,sign*-.5,0,Math.PI*2);ctx.stroke()
 }
 ctx.restore()
}
export function paint(ctx,field){
 const {width:w,height:h,depth,boxes,flakes}=field
 ctx.clearRect(0,0,w,h)
 for(const b of boxes){
   if(b.slot<0)tiny(ctx,b,h)
   if(b.landed)ridge(ctx,b.cap,b.cx-b.w/2-1,h-b.top+1,b.w+2,'#f8fdff')
 }
 const fill=ctx.createLinearGradient(0,h-18,0,h)
 fill.addColorStop(0,'#ffffff');fill.addColorStop(1,'#d7e9fd')
 ridge(ctx,depth,0,h,w,fill)
 for(const f of flakes){
   if(f.z>h+3)continue
   const x=f.x*w,y=h-f.z
   ctx.globalAlpha=x<w*.12||x>w*.88||y>h-100?.92:.42
   ctx.fillStyle='#fff'
   ctx.beginPath();ctx.arc(x,y,f.r,0,Math.PI*2);ctx.fill()
 }
 ctx.globalAlpha=1
}
