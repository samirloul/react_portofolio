export const themes={
 auto:'Automatisch|Automatic|تلقائي',spring:'Lente|Spring|الربيع',summer:'Zomer|Summer|الصيف',
 autumn:'Herfst|Autumn|الخريف',winter:'Winter|Winter|الشتاء',ramadan:'Ramadan|Ramadan|رمضان',
 eid:'Eid|Eid|العيد',plain:'Rustig|Simple|هادئ'
}
export function season(date=new Date()){
 try{
   const fmt=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric',day:'numeric'})
   if(fmt.resolvedOptions().calendar==='islamic-umalqura'){
     const parts=Object.fromEntries(fmt.formatToParts(date).map(p=>[p.type,+p.value]))
     if(parts.month===9)return 'ramadan'
     if(parts.month===10&&parts.day<=3||parts.month===12&&parts.day>=10&&parts.day<=13)return 'eid'
   }
 }catch{}
 return ['winter','spring','summer','autumn'][Math.floor(((date.getMonth()+1)%12)/3)]
}
export function period(hour=new Date().getHours()){
 return hour<5||hour>=22?3:hour<12?0:hour<18?1:2
}
const greetings=['Goedemorgen|Good morning|صباح الخير','Goedemiddag|Good afternoon|نهارك سعيد','Goedenavond|Good evening|مساء الخير','Welterusten|Sweet dreams|تصبح على خير']
const lines=['Een kopje koffie voor jou. Voor wie is de knuffel?|Coffee for you. Who gets the hug?|القهوة إلك، والحضن لمين؟','Wie zou jij nu bij je op het kleed willen hebben?|Who would you invite to our picnic?|مين حابب تعزم عالنزهة؟','De popcorn staat klaar. Wie kijkt er mee?|Popcorn’s ready. Who’s watching with you?|الفوشار جاهز، مين رح يحضر معك؟','Stuur iemand nog even een knuffel voor het slapen.|Send a bedtime hug to someone you miss.|ابعت حضن قبل النوم لحدا مشتاقله.']
export function welcome(t,choice){
 const n=period(),theme=choice==='auto'?season():choice
 const special=theme==='ramadan'?'Ramadan mubarak|Ramadan Mubarak|رمضان مبارك':theme==='eid'?'Eid mubarak|Eid Mubarak|عيد مبارك':'Bruno & Lucia'
 return `<div class="moodbar"><span>${t(special)}</span><label>${t('Sfeer|Mood|الأجواء')} <select id="season">${Object.entries(themes).map(([v,label])=>`<option value="${v}" ${choice===v?'selected':''}>${t(label)}${v==='auto'?' · '+t(themes[season()]):''}</option>`).join('')}</select></label></div>
 <section class="hero hello"><div><h1>${t(greetings[n])}</h1><p>${t(lines[n])}</p>
 <a href="#new/hug" class="primary">${t('Stuur een knuffel|Send a Hug|ابعت حضن')} ↗</a>
 <a class="browse" href="#new/quiz">${t('Start een quiz|Start a quiz|ابدأ تحدّي')}</a></div>
 <figure class="scene${n}" aria-hidden="true"></figure></section>`
}
export function arrival(t,name){
 return `<div class="arrival"><h1>${t('Post voor jou!|You’ve got mail!|إلك رسالة!')}</h1>
 <p>${t('Van|From|من')} <bdi>${name}</bdi></p>
 <button id="unseal" type="button"><span class="mail" aria-hidden="true"><i></i><b>♥</b></span>${t('Open je bericht|Open your message|افتح رسالتك')}</button></div>`
}

// Low-volume soundscape, active only on the welcome screen with music enabled.
export function ambience(ctx,n){
 const out=ctx.createGain(),buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 out.gain.value=.018
 out.connect(ctx.destination)
 const samples=buf.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const air=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 air.buffer=buf;air.loop=true
 filter.frequency.value=[560,850,320,480][n]
 air.connect(filter).connect(out)
 air.start()
 function pulse(){
   const start=ctx.currentTime+.2
   for(let j=0;j<[3,2,4,5][n];j++){
     const at=start+j*[.17,.23,.095,.075][n],osc=ctx.createOscillator(),gain=ctx.createGain()
     const f=[2350,1760,180,3680][n]*(1+Math.random()*.09)
     osc.frequency.setValueAtTime(f,at)
     osc.frequency.exponentialRampToValueAtTime(f*[1.45,1.3,.5,1.01][n],at+.095)
     gain.gain.setValueAtTime(.0001,at)
     gain.gain.linearRampToValueAtTime([.12,.1,.36,.04][n],at+.012)
     gain.gain.exponentialRampToValueAtTime(.0001,at+(n===3?.06:.12))
     osc.connect(gain).connect(out);osc.start(at);osc.stop(at+.15)
   }
 }
 pulse()
 const task=setInterval(pulse,[7500,9100,5400,4300][n])
 return ()=>{clearInterval(task);air.stop();out.disconnect()}
}
