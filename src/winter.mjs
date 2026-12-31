// The winter scene lives outside #root so a question change never restarts the snowfall.
const treats=[
 ['Stuur een vriend je grappigste herinnering van dit jaar.|Send a friend your funniest memory together this year.|ابعت لرفيقك أضحك ذكرى إلكن هالسنة.',143],
 ['Wie verdient er vandaag een warme chocolademelk? Nodig diegene uit.|Who deserves hot chocolate today? Invite them along.|مين بيستاهل شوكولا سخنة اليوم؟ اعزمه.',128],
 ['Kies een lied dat jullie jaar samenvat en stuur het door.|Send a song that sums up your year together.|ابعت أغنية بتلخّص سنتكن سوا.',59],
 ['Vertel iemand wat je dit jaar van diegene hebt geleerd.|Tell someone what they taught you this year.|احكي لحدا شو تعلمت منه هالسنة.',63],
 ['Kies samen een film voor een avond onder een deken.|Pick a movie for a cosy night in together.|اختاروا فيلم لسهرة دافية سوا.',134],
 ['Plan met een vriend een wandeling onder de lichtjes.|Plan a walk under the lights with a friend.|اتفقوا على مشوار سوا بين الأضواء.',135],
 ['Wie maakte je aan het lachen toen je het nodig had? Bedank diegene.|Thank someone who made you laugh on a tough day.|اشكر حدا ضحكك بيوم صعب.',50],
 ['Bedenk samen één avontuur voor het nieuwe jaar.|Dream up one adventure together for the new year.|خططوا لمغامرة سوا بالسنة الجديدة.',125]
]
export function winterScene({t,notes,tile,celebrate}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const scene=document.createElement('div')
 scene.id='winter-scene'
 scene.innerHTML='<canvas aria-hidden="true"></canvas><div class="bank"></div><div class="parcels"></div><dialog class="winter-card"></dialog>'
 document.body.append(scene)
 const canvas=scene.querySelector('canvas'),ctx=canvas.getContext('2d')
 const dialog=scene.querySelector('dialog'),tray=scene.querySelector('.parcels')
 const now=new Date(),day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)
 const key='bearWinterDay'
 let enabled=localStorage.bearWinter!=='off'
 let elapsed=Math.min(60,Math.max(0,Number(sessionStorage.getItem('snowTime'))||0))
 let opened=localStorage.getItem(key)===String(day)?Number(localStorage.bearOpened)&15:0
 let width,height,flakes=[],frame=0,last=0,shown=0
 const gifts=[]
 function fit(){
   width=innerWidth;height=innerHeight
   const dpr=Math.min(devicePixelRatio||1,1.5)
   canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
   ctx?.setTransform(dpr,0,0,dpr,0,0)
   flakes=Array.from({length:Math.min(155,Math.round(width/8)+35)},()=>({
     x:Math.random()*width,y:Math.random()*height,r:.7+Math.random()*2.2,a:Math.random()*6.28
   }))
 }
 function snow(dt,time){
   if(!ctx)return
   ctx.clearRect(0,0,width,height)
   for(const f of flakes){
     f.y+=dt*(22+f.r*19)
     if(f.y>height-12-elapsed*.42){f.y=-6;f.x=Math.random()*width}
     const x=f.x+Math.sin(time*.00085+f.a)*(8+4*f.r)
     const edge=x<width*.1||x>width*.9
     ctx.fillStyle='rgba(255,255,255,'+(edge?.95:.31)+')'
     ctx.beginPath();ctx.arc(x,f.y,f.r,0,Math.PI*2);ctx.fill()
   }
 }
 function update(){
   const seconds=reduced.matches?60:elapsed
   scene.style.setProperty('--drift',Math.round(seconds*.42)+'px')
   while(shown<4&&seconds>=[0,5,12,21][shown]){
     const i=shown++
     const gift=document.createElement('button')
     gift.className='parcel p'+i
     gift.innerHTML='<span class="bow"></span><span class="lid"></span>'
     gift.type='button'
     gift.onclick=()=>openGift(i)
     const falling=!reduced.matches&&seconds<[.5,5.5,12.5,21.5][i]
     if(falling){
       gift.disabled=true
       gift.classList.add('fall')
       setTimeout(()=>{gift.disabled=false;gift.classList.remove('fall')},3100)
     }
     gifts.push(gift);tray.append(gift);labels()
   }
 }
 function labels(){
   gifts.forEach((g,i)=>{
     const done=!!(opened&(1<<i))
     g.classList.toggle('unwrapped',done)
     const label=t(done?'Bekijk kaart|View card|شوف البطاقة':'Open cadeau|Open gift|افتح هدية')+' '+(i+1)
     g.title=label;g.setAttribute('aria-label',label)
   })
 }
 function openGift(i){
   const fresh=!(opened&(1<<i))
   opened|=1<<i
   localStorage.setItem(key,String(day));localStorage.bearOpened=String(opened)
   labels()
   const [prompt,picture]=treats[(day+i*3)%treats.length]
   const count=opened.toString(2).split('1').length-1
   dialog.innerHTML=`<form method="dialog"><button class="dismiss" aria-label="${t('Sluiten|Close|إغلاق')}">×</button></form>
   <b>${t('Winterpost|Winter mail|بريد الشتاء')} · ${count}/4</b>${tile(picture)}<h2>${t(prompt)}</h2>
   <button class="primary" type="button">${t('Deel de opdracht|Share challenge|شارك التحدي')}</button>
   <p role="status">${count===4?t('Alles open! Morgen liggen er weer vier pakjes.|All unwrapped! Four new gifts tomorrow.|فتحت الكل! بكرا في أربع هدايا جديدة.'):''}</p>`
   dialog.querySelector('.primary').onclick=async()=>{
     const text=t(prompt),url=location.origin+'/games#new/winter'
     try{
       if(navigator.share)await navigator.share({text,url})
       else{
         await navigator.clipboard.writeText(text+' '+url)
         dialog.querySelector('p').textContent=t('Gekopieerd!|Copied!|تم النسخ!')
       }
     }catch(e){if(e.name!=='AbortError')window.prompt(t('Kopieer|Copy|انسخ'),text+' '+url)}
   }
   dialog.showModal()
   if(fresh){notes([523,659,784,1047]);celebrate()}
 }
 function draw(time){
   frame=requestAnimationFrame(draw)
   if(last&&time-last<32)return
   const dt=last?Math.min(.1,(time-last)/1000):0
   last=time
   if(elapsed<60){elapsed=Math.min(60,elapsed+dt);update()}
   snow(dt,time)
 }
 function refresh(){
   cancelAnimationFrame(frame);last=0
   sessionStorage.setItem('snowTime',String(elapsed))
   scene.hidden=!enabled
   document.body.classList.toggle('winter',enabled)
   if(!enabled||document.hidden)return
   fit();update();snow(0,0)
   if(!reduced.matches)frame=requestAnimationFrame(draw)
 }
 function bind(button){
   labels()
   button.setAttribute('aria-pressed',String(enabled))
   button.onclick=()=>{
     enabled=!enabled
     localStorage.bearWinter=enabled?'on':'off'
     refresh();bind(button)
     for(const img of document.querySelectorAll('.hero img'))img.src=cover()
   }
 }
 const cover=()=>enabled?'/bear/winter.webp':'/bear/friends.webp'
 window.addEventListener('resize',refresh)
 window.addEventListener('pagehide',refresh)
 window.addEventListener('pageshow',refresh)
 document.addEventListener('visibilitychange',refresh)
 reduced.addEventListener?.('change',refresh)
 refresh()
 return {bind,cover}
}
