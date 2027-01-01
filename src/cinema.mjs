const films=[
 [1,15,'Een hart voor Lucia|A heart for Lucia|قلب للوسيا'],
 [5,30,'Oeps, Bruno!|Oops, Bruno!|شو عملت يا برونو؟'],
 [4,30,'Onder de kerstboom|Under the Christmas tree|تحت شجرة الميلاد'],
 [3,13,'Het portret|The portrait|الرسمة'],
 [6,15,'Wie is de sterkste?|Who’s stronger?|مين الأقوى؟'],
 [2,15,'Samen in de regen|Together in the rain|سوا تحت المطر'],
]
export function cinema(t){
 const feature=`<section id="premiere">
 <div class="reelTop"><h1>${t(films[0][2])}</h1>
 <button id="toGames">${t('Bekijk spellen|See games|شوف الألعاب')} ↓</button></div>
 <video id="opening" controls playsinline poster="/cinema/cover.webp" src="/cinema/film1.mp4" aria-label="${t(films[0][2])}"></video>
 <button hidden id="listen">${t('Geluid aan|Sound on|شغّل الصوت')}</button></section>`
 const strip=`<section class="cinema" aria-labelledby="cinemaTitle">
 <div class="reelTop"><h2 id="cinemaTitle">${t('Berenbios|Bear cinema|سينما الدببة')}</h2>
 <button id="marathon">▶ &nbsp;${t('Speel alles|Play all|شغّل الكل')} · <bdi>1:58</bdi></button></div>
 <div class="reels">${films.map(([id,seconds,title],i)=>`<button id="reel${i}" aria-haspopup="dialog"><span><img src="/cinema/film${id}.webp" alt=""><bdi>0:${seconds}</bdi></span>${t(title)}</button>`).join('')}</div>
 <dialog id="theatre" aria-labelledby="filmTitle">
 <div class="reelTop"><strong id="filmTitle" aria-live="polite"></strong><button id="leaveFilm" autofocus aria-label="${t('Sluiten|Close|إغلاق')}">×</button></div>
 <video id="film" playsinline controls preload="none"></video>
 <div class="reelTop"><button id="prevFilm">${t('Vorige|Previous|السابق')}</button><span id="filmIndex"></span><button id="nextFilm">${t('Volgende|Next|التالي')}</button></div>
 </dialog></section>`
 return {feature,strip}
}

export function bindCinema({$,t,mute,syncMusic}){
 const box=$('#theatre'),video=$('#film')
 const opening=$('#opening'),listen=$('#listen')
 let active=true
 const update=()=>{listen.hidden=!opening.muted||opening.paused||opening.ended}
 opening.onplay=opening.onpause=opening.onended=()=>{update();syncMusic()}
 opening.onvolumechange=update
 listen.onclick=()=>{opening.muted=false;opening.play().catch(()=>{});update()}
 $('#toGames').onclick=()=>{
   opening.pause()
   const target=$('#gamesList')
   target.focus({preventScroll:true})
   target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 opening.muted=mute()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   opening.play().catch(err=>{
     if(!active||box.open||opening.muted||err.name!=='NotAllowedError')return
     opening.muted=true
     return opening.play().catch(()=>{})
   }).then(()=>{if(active)update()})
 }
 let current=0,all=false,serial=0
 function show(i,continuous=false){
   const ticket=++serial
   current=(i+films.length)%films.length
   all=continuous
   const [id,,title]=films[current]
   if(!box.open){
     opening.pause()
     box.showModal()
     video.muted=mute()
     syncMusic()
   }
   $('#filmTitle').textContent=t(title)
   $('#filmIndex').textContent=(current+1)+' / '+films.length
   video.poster=id===1?'/cinema/cover.webp':'/cinema/film'+id+'.webp'
   video.src='/cinema/film'+id+'.mp4'
   video.play().catch(()=>{
     if(ticket===serial)$('#filmTitle').textContent=t(title)+' · '+t('Druk op afspelen|Press play|اضغط تشغيل')
   })
 }
 function stop(){
   ++serial
   all=false
   video.pause()
   video.removeAttribute('src')
   video.load()
   if(box.open)box.close()
   syncMusic()
 }
 $('#marathon').onclick=()=>show(0,true)
 films.forEach((_,i)=>$('#reel'+i).onclick=()=>show(i))
 $('#nextFilm').onclick=()=>show(current+1,all)
 $('#prevFilm').onclick=()=>show(current-1,all)
 $('#leaveFilm').onclick=()=>box.close()
 box.onclose=()=>{if(!box.open)stop()}
 box.onclick=e=>{if(e.target===box)box.close()}
 video.onended=()=>{if(all&&current<films.length-1)show(current+1,true)}
 return ()=>{active=false;opening.onplay=opening.onpause=opening.onended=opening.onvolumechange=null;opening.pause();box.onclose=null;if(box.open)stop()}
}
