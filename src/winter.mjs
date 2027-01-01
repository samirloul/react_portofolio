import {snowField,paint} from './snow.mjs'

export function landscape(name){
 const path='/bear/'+name
 return matchMedia('(prefers-reduced-motion: reduce)').matches?
   `<img class="landscape" src="${path}.webp" alt="">`:
   `<video class="landscape" autoplay loop muted playsinline disablepictureinpicture aria-hidden="true" poster="${path}.webp" src="${path}.mp4"></video>`
}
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
export function winterScene({t,notes,tile,celebrate,initial}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const scene=document.createElement('div')
 scene.id='winter-scene'
 scene.innerHTML='<canvas aria-hidden="true"></canvas><div class="parcels"></div><dialog class="winter-card"></dialog>'
 document.body.append(scene)
 const canvas=scene.querySelector('canvas'),ctx=canvas.getContext('2d')
 const dialog=scene.querySelector('dialog'),tray=scene.querySelector('.parcels')
 const now=new Date(),day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)
 const key='bearWinterDay'
 let enabled=initial
 let opened=localStorage.getItem(key)===String(day)?Number(localStorage.bearOpened)&15:0
 let frame=0,last=0
 const gifts=[]
 const field=snowField(innerWidth,innerHeight)
 function fit(){
   const viewport=window.visualViewport
   const w=innerWidth,h=viewport?.scale===1?Math.round(viewport.height):innerHeight
   document.body.style.setProperty('--visible',h+'px')
   document.body.style.setProperty('--keyboard',Math.max(0,innerHeight-h-(viewport?.offsetTop||0))+'px')
   field.resize(w,h)
   const dpr=Math.min(devicePixelRatio||1,1.5)
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
   ctx?.setTransform(dpr,0,0,dpr,0,0)
 }
 function update(dt){
   field.step(dt,reduced.matches)
   for(const box of field.boxes){
     const i=box.slot
     if(i<0)continue
     let gift=gifts[i]
     if(!gift){
       gift=document.createElement('button')
       gift.className='parcel p'+i
       gift.innerHTML='<span class="bow"></span><span class="lid"></span>'
       gift.type='button'
       gift.onclick=()=>openGift(i)
       gifts.push(gift);tray.append(gift);labels()
     }
     gift.disabled=!box.landed
     const transform=`translate3d(${box.cx-box.w/2}px,${-box.base}px,0) rotate(${box.angle}rad)`
     if(gift.style.transform!==transform)gift.style.transform=transform
   }
   if(ctx)paint(ctx,field)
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
   dialog.innerHTML=`${landscape("lake")}<form method="dialog"><button class="dismiss" aria-label="${t('Sluiten|Close|إغلاق')}">×</button></form>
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
   dialog.onclose=()=>{dialog.innerHTML=''}
   dialog.showModal()
   if(fresh){notes([523,659,784,1047]);celebrate()}
 }
 function draw(time){
   frame=requestAnimationFrame(draw)
   if(last&&time-last<32)return
   const dt=last?Math.min(.1,(time-last)/1000):0
   last=time
   update(dt)
 }
 function refresh(){
   cancelAnimationFrame(frame);last=0
   scene.hidden=!enabled
   document.body.classList.toggle('winter',enabled)
   if(!enabled||document.hidden)return
   fit();update(0)
   if(!reduced.matches)frame=requestAnimationFrame(draw)
 }
 window.addEventListener('resize',refresh)
 window.visualViewport?.addEventListener('resize',()=>{
   refresh()
   const input=document.activeElement
   if(enabled&&input?.matches('input,textarea'))input.scrollIntoView({block:'nearest'})
 })
 window.visualViewport?.addEventListener('scroll',()=>{
   const v=window.visualViewport
   if(enabled&&v.scale===1)document.body.style.setProperty('--keyboard',Math.max(0,innerHeight-v.height-v.offsetTop)+'px')
 })
 window.addEventListener('pagehide',()=>cancelAnimationFrame(frame))
 window.addEventListener('pageshow',refresh)
 document.addEventListener('visibilitychange',refresh)
 reduced.addEventListener?.('change',refresh)
 refresh()
 return {labels,set(value){if(value!==enabled){enabled=value;refresh()}}}
}
