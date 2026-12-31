import {themes,season,period,welcome,arrival,ambience} from './moments.mjs'
import './bear.css'
import {cinema,bindCinema} from './cinema.mjs'
import {startDuel} from './duel.mjs'
import {winterScene,landscape} from './winter.mjs'
import {sets,cards} from './questions.mjs'

const $=s=>document.querySelector(s)
const root=$('#root')
const langs=['nl','en','ar']
let lang=localStorage.bearLang||navigator.language.slice(0,2)
if(!langs.includes(lang))lang='en'
const clean=s=>s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').trim()
const t=s=>clean(s.split('|')[langs.indexOf(lang)]??s.split('|')[0])
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const games={
 quiz:['🧠','Ken je mij?|Know me?|قديش بتعرفني؟','Raad mijn favorieten|Guess my favourites|خمّن شو بحب','#ffe1a3'],
 birthday:['🎂','Jarig!|Birthday box|عيد ميلادي','Pak straks je wensen uit|Unwrap wishes later|افتح أمنياتك بوقتها','#ffd2df'],
 match:['💞','Onze match|Our match|قديش منشبه بعض؟','Kiezen we hetzelfde?|Same answers?|منختار نفس الشي؟','#e1d6ff'],
 stars:['🌟','Mijn sterren|My stars|نجومي','Elke ster is een bericht|A note in every star|رسالة بكل نجمة','#c9e6ff'],
 vote:['🏆','Wie van ons?|Who would…?|مين فينا؟','Stem op je vrienden|Vote with friends|صوّت لرفقاتك','#ffdab9'],
 flags:['🚩','Red flag?','Vergelijk je grenzen|Compare your takes|قارنوا آراءكن','#ccecd6'],
 letter:['💌','Open op…|Open on…|افتح بتاريخ…','Een brief voor later|A letter for later|رسالة لبعدين','#ffced2'],
 pet:['🧸','Onze beer|Our bear|دبدوبنا','Voer Bruno elke dag|Feed Bruno daily|طعمي برونو كل يوم','#f4e3ba'],
 day:['','Onze dag|Our day|يومنا سوا','Maak een dagplan voor twee|Plan a day for two|خططوا ليوم سوا','#ffdac2'],
 duel:['','Fotoduel|Photo duel|تحدي الصور','Vind de paren · solo of samen|Match pairs · solo or together|طابق الصور لحالك أو سوا','#d6cbff'],
 winter:['','Winterquiz|Winter quiz|تحدي الشتا','5 winterfavorieten|5 winter favourites|٥ اختيارات شتوية','#c9ece5']
}
const api=(import.meta.env.VITE_API_BASE_URL||'').trim().replace(/\/+$/,'').replace(/\/api$/,'')+'/api/bears'
const base=location.origin+'/games'
let timer,audio,busy=false,musicKind='quiz'
const mute=()=>localStorage.bearMute==='1'
function notes(seq){
 if(mute()||!window.AudioContext)return
 try{
 audio??=new AudioContext()
 audio.resume().catch(()=>{})
 seq.forEach((f,i)=>{
 const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+i*.13
 osc.frequency.value=f
 gain.gain.setValueAtTime(.055,at)
 gain.gain.exponentialRampToValueAtTime(.0001,at+.29)
 osc.connect(gain).connect(audio.destination)
 osc.start(at);osc.stop(at+.31)
 })
 }catch{/* sound optional */}
}
function speak(msg){
 const line=new SpeechSynthesisUtterance(t(msg).replace(/[^\p{L}\p{M} !?.…]/gu,''))
 line.lang={nl:'nl-NL',en:'en-US',ar:'ar-SA'}[lang]
 line.pitch=1.28
 speechSynthesis.cancel()
 speechSynthesis.speak(line)
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(let i=0;i<32;i++){
 const chip=document.createElement('i')
 chip.className='confetti'
 chip.style.left=Math.random()*100+'%'
 chip.style.background=['#ff5775','#fab930','#9c6bee','#2eb9ac'][i%4]
 chip.style.animationDelay=Math.random()*.55+'s'
 document.body.append(chip)
 setTimeout(()=>chip.remove(),3000)
 }
}
const mine=()=>JSON.parse(localStorage.bearGames||'{}')
const save=(id,data)=>{
 const m=mine()
 if(data)m[id]=data
 else delete m[id]
 localStorage.bearGames=JSON.stringify(m)
}
const errors={
 youtube:'Gebruik een geldige https-link van YouTube.|Enter a valid HTTPS YouTube link.|أدخل رابط يوتيوب صحيح يبدأ بـ https',
 time:'Kies een tijd in de komende twee jaar.|Choose a time within two years.|اختار وقت خلال سنتين',
 storage:'Opslag nog niet aangesloten.|Storage not connected yet.|التخزين مو جاهز',
 today:'Bruno zit vol! Morgen weer 🐻|Full tummy! Come back tomorrow 🐻|برونو شبع، ارجع بكرا 🐻',
 missing:'Deze link bestaat niet meer.|This link has expired.|الرابط مو موجود',
 denied:'Gebruik je privélink.|Use your private link.|استخدم رابطك الخاص',
 closed:'Deze ronde is gesloten.|Round closed.|انتهت الجولة',
 full:'Al 100 reacties!|Already 100 replies!|وصلنا لـ ١٠٠ رد!',
 invalid:'Controleer je invoer en dubbele opties.|Check your entries and duplicates.|راجع البيانات والتكرار',
 photo:'Kies een kleinere foto (JPG/PNG).|Pick a smaller photo (JPG/PNG).|اختار صورة أصغر'
}
function warn(code){
 $('#alert').textContent=t(errors[code]||'Dat ging mis. Probeer opnieuw.|Oops! Please try again.|جرّب مرة تانية')
}
async function request(data,next){
 if(busy)return
 const initial=location.hash
 busy=true
 root.setAttribute('aria-busy','true')
 $('#alert').textContent=t('Even geduld…|One moment…|لحظة…')
 try{
 const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const out=await res.json()
 if(location.hash!==initial&&data.action!=='create')return
 if(!res.ok)return warn(out.error)
 $('#alert').textContent=''
 next(out)
 }catch{warn()}finally{busy=false;root.removeAttribute('aria-busy');if(location.hash!==initial&&data.action!=='create')route()}
}
const button=(id,label,style='primary')=>`<button type="button" class="${style}" id="${id}">${t(label)}</button>`
const field=(label,inside)=>`<label>${t(label)}${inside}</label>`
const input=(id,max=30)=>`<input id="${id}" required maxlength="${max}" pattern=".*\\S.*" autocomplete="off">`
const person=()=>field('Je naam of bijnaam|Your nickname|اسمك أو لقبك',input('name'))
const small=s=>`<p>${t(s)}</p>`
const form=(body,label)=>`<form>${body}<button class="primary">${t(label)}</button></form>`
const click=(s,f)=>{$(s).onclick=f}
const submit=f=>{$('form').onsubmit=e=>{e.preventDefault();if(!busy)f()}}
const val=id=>$('#'+id).value.trim()
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h}
const hugTitle='Stuur een knuffel|Send a Hug|ابعت حضن'
const title=k=>t(k==='hug'?hugTitle:games[k][1])
const cover=k=>k==='hug'?'<img class="hugpic" src="/bear/letter.jpg" alt="">':k==='day'?tile(144):k==='duel'?tile(145):k==='winter'?tile(140):tile(48+Object.keys(games).indexOf(k))
const intro=k=>`<div class="art">${cover(k)}</div><h1>${title(k)}</h1>`
const video=k=>`<video muted playsinline loop ${matchMedia('(prefers-reduced-motion: reduce)').matches?'controls':'autoplay'} poster="/bear/${['surprise','together','champions','goodbye'].includes(k)?k:'friends'}.webp" src="/bear/${k}.mp4"></video>`
const date=n=>new Date(n).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short'})
const inviteCopy={
 hug:'Ik stuur je een knuffel!|I sent you a hug!|بعتلك حضن!',
 day:'Jij kiest, ik kies. Wat wordt ons dagje uit?|Let’s pick our perfect day together!|خلينا نختار يومنا سوا!',
 winter:'Welke vijf winterfavorieten kies ik? Raad ze allemaal!|Can you guess all five of my winter favourites?|بتعرف شو أكتر خمس شغلات بحبها بالشتا؟',
 quiz:'Hoe goed ken je me? Klop mijn vrienden!|How well do you know me? Beat my friends!|قديش بتعرفني؟ تحدّى رفقاتي!',
 birthday:'Laat een wens achter. Ik mag pas op mijn verjaardag kijken!|Leave me a wish. I can only open it on my birthday!|اتركلي أمنية بفتحها بعيد ميلادي!',
 match:'Zou jij hetzelfde kiezen als ik?|Would you choose the same as me?|بتختار نفس اختياراتي؟',
 stars:'Laat een ster achter in mijn hemel.|Leave a star in my sky.|اترك نجمة بسماي.',
 letter:'Ik heb een brief voor je verstopt.|I hid a letter for you.|خبيتلك رسالة.',
 pet:'Help je Bruno vandaag te voeren?|Help me feed Bruno today?|منطعمي برونو سوا اليوم؟',
 vote:'Wie van ons? Tijd om te stemmen!|Which of us? Time to vote!|مين فينا؟ يلا نصوّت!',
 flags:'Waar ligt jouw grens? Vergelijk met mij.|Where do you draw the line? Compare with me.|وين حدودك؟ قارن معي.'
}
const invitation=id=>new URL(api+'/card/'+lang+'/'+id,location.origin).href
let releaseCinema
function screen(body,wide=false){
 releaseCinema?.()
 releaseCinema=null
 if($("#preview")?.src)URL.revokeObjectURL($("#preview").src)
 clearInterval(timer)
 window.speechSynthesis?.cancel()
 document.documentElement.lang=lang
 document.documentElement.dir=lang==='ar'?'rtl':'ltr'
 document.title='Bearly Friends 🐻'
 root.innerHTML=`<header><a href="#home" class="brand">${tile(50)} Bearly Friends</a>
 <button id="music" aria-label="${t('Muziek|Music|موسيقى')}" aria-expanded="false">♫</button>
 <div id="mix" hidden>${field('Soundtrack|Soundtrack|الموسيقى',`<select id="track">${['Per spel|By game|حسب اللعبة','Velvet Café','Moon Letters','Sun Picnic','Uit|Off|إيقاف'].map((label,i)=>`<option value="${i}" ${i===mixChoice()?'selected':''}>${t(label)}</option>`).join('')}</select>`)}</div>
 <button id="snow" aria-label="${t('Winterthema|Winter theme|أجواء الشتاء')}">❄</button>
 <button id="theme"   aria-label="${t('Thema|Theme|المظهر')}">◐</button>
 <button id="sound" aria-label="${t('Geluid|Sound|الصوت')}">${mute()?'×':'◖))'}</button>
 <select aria-label="Language" id="lang">${langs.map(l=>`<option value="${l}" ${l===lang?'selected':''}>${l.toUpperCase()}</option>`).join('')}</select></header>
 <main class="${wide?'wide':'panel'}">${body}<div role="status" id="alert"></div></main>
 <footer><a href="#home">⌂ ${t('Spelen|Play|العب')}</a><a href="#mine">${t('Mijn links|My links|روابطي')}</a></footer>`
 winter.bind($('#snow'))
 $('#lang').onchange=e=>{localStorage.bearLang=lang=e.target.value;route()}
 click('#music',()=>{
   $('#mix').hidden=!$('#mix').hidden
   $('#music').setAttribute('aria-expanded',String(!$('#mix').hidden))
 })
 $('#track').onchange=()=>{
   localStorage.mixChoice=val('track')
   if(mixChoice()!==4&&mute())$('#sound').click()
   started=true
   syncMusic()
 }
 syncMusic()
 click('#sound',()=>{localStorage.bearMute=mute()?'0':'1';if(mute())window.speechSynthesis?.cancel();$('#sound').textContent=mute()?'×':'◖))';notes([660,880]);syncMusic()})
 click('#theme',()=>{localStorage.bearTheme=document.body.classList.toggle('dark')?'dark':''})
 root.scrollTop=0;scrollTo(0,0)
}
document.body.classList.toggle('dark',localStorage.bearTheme==='dark')
document.addEventListener('click',e=>{if(e.target.closest('button,a')&&!e.target.closest('.pick,.cinema,#premiere'))notes([625])})
function home(){
 const {feature,strip}=cinema(t)
 musicKind='quiz'
 screen(`${welcome(t,mood)}
 ${feature}
 ${strip}
 ${activeMood()==='winter'?`<a class="seasonal" href="#new/winter">${landscape("train")}<div><b>${t('Winterquiz|Winter quiz|تحدي الشتا')}</b><small>${t('5 fotovragen|5 photos|٥ أسئلة بالصور')}</small></div><strong>↗</strong></a>`:`<a class="quiet" href="#new/winter">${t('Winterquiz|Winter quiz|تحدي الشتا')} ↗</a>`}
 <div class="row"><h2>${t('Kies je spel|Pick a game|اختار لعبتك')}</h2><a href="#mine">${t('Mijn links|My links|روابطي')} ↗</a></div>
 <div class="grid">${Object.entries(games).filter(([k])=>k!=='winter').sort(([a],[b])=>Number(['day','duel'].includes(b))-Number(['day','duel'].includes(a))).map(([k,[emoji,label,sub,color]])=>`<a href="#new/${k}" style="background:${color}"><div class="cover">${cover(k)}</div><strong>${t(label)}</strong><small>${t(sub)}</small></a>`).join('')}</div>`,true)
 $('#season').onchange=e=>{selectMood(e.target.value);home()}
 releaseCinema=bindCinema({$,t,mute,syncMusic})
}
const count=()=>field('Ronde|Round|الجولة',`<select id="size"><option value="5">${t('5 vragen · snel|5 questions · quick|٥ أسئلة سريعة')}</option><option value="10">${t('10 vragen|10 questions|١٠ أسئلة')}</option><option value="20">${t('20 vragen|20 questions|٢٠ سؤال')}</option></select>`)

const songField=own=>field(own?'Verrassing na het spelen · YouTube (optioneel)|After-game surprise · YouTube (optional)|مفاجأة بعد اللعب · يوتيوب اختياري':'Een liedje voor de maker · YouTube (optioneel)|A song for the host · YouTube (optional)|أغنية لصاحب اللعبة · يوتيوب اختياري','<input type="url" id="youtube" dir="ltr" maxlength="600" placeholder="https://youtu.be/…" autocomplete="off">')
const track=id=>id?`<a class="record" href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener noreferrer">${tile(59)}<strong>${t('Open op YouTube|Open on YouTube|افتح على يوتيوب')} ↗</strong></a>`:''
const dayIntro='Kies vijf favorieten. Je vriend kiest ook. Bij verschillende keuzes komen jullie om de beurt aan bod.|Pick five favourites each. When you disagree, you take turns choosing.|كل واحد يختار خمس شغلات. لما تختلفوا مناخد اختياراتكن بالتناوب.'
function makeHug(){
 musicKind='hug'
 screen(cover('hug')+'<h1>'+title('hug')+'</h1>'+form(person()+
 field('Voor wie?|Who’s it for?|لمِين؟',input('to'))+
 field('Jouw bericht|Your message|رسالتك','<textarea required maxlength="600" dir="auto" id="letter"></textarea>')+
 small('Je naam staat in het linkvoorbeeld. Iedereen met de link kan je bericht lezen.|Your name appears in the preview. Anyone with the link can read your note.|اسمك بيظهر بالمعاينة. أي حدا معه الرابط بيقدر يقرأ رسالتك.'),
 'Maak mijn link|Create my link|أنشئ الرابط'))
 submit(()=>{if(!val('letter'))return warn('invalid')
 publish({kind:'hug',action:'create',name:val('name'),to:val('to'),letter:val('letter')})})
}
function openMail(g){
 screen(arrival(t,esc(g.name))+`<article hidden id="cardBody" tabindex="-1">
 ${cover('hug')}<h2 dir="auto">${esc(g.to||g.name)}</h2>
 <blockquote dir="auto">${esc(g.letter)}</blockquote>
 <p>${t('Van|From|من')} <bdi>${esc(g.name)}</bdi></p>
 ${button('answer','Schrijf terug|Write back|ردّ برسالة')}
 <a class="soft gameLink" href="#new/hug">${t(hugTitle)}</a></article>`)
 click('#unseal',()=>{
   const card=$('#cardBody')
   $('#unseal').disabled=true
   $('#unseal').classList.add('opening')
   notes([523,659,784,1047])
   const show=()=>{
     if(!card.isConnected)return
     $('.arrival').hidden=true
     card.hidden=false
     card.focus()
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)celebrate()
   }
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)show()
   else setTimeout(show,680)
 })
 click('#answer',()=>{
   if(g.kind==='letter'){
     screen(cover('hug')+form(person(),'Verder|Next|كمّل'))
     submit(()=>finish(g,{id:g.id,name:val('name'),action:'send',answers:[]}))
     return
   }
   screen(cover('hug')+form(person()+field('Jouw antwoord|Your reply|ردّك','<textarea required id="msg" maxlength="600" dir="auto"></textarea>'),'Verstuur|Send|إرسال'))
   submit(()=>{
     if(!val('msg'))return warn('invalid')
     request({action:'send',id:g.id,name:val('name'),message:val('msg'),answers:[]},()=>{
       screen(cover('hug')+small('Je antwoord is verstuurd!|Your reply was sent!|وصل ردّك!')+`<a class="primary" href="#new/hug">${t(hugTitle)}</a>`)
       notes([523,784,1047])
     })
   })
 })
}
function create(kind){
 const timed=['birthday','letter','stars'].includes(kind)
 musicKind=kind
 screen(intro(kind)+form(person()+(kind==='day'?small(dayIntro):kind==='winter'?small('5 foto’s · Kies je favorieten|5 photos · Pick your favourites|٥ صور · اختار المفضل عندك'):sets[kind]?count():'')+
 (timed?field('Openen op|Unlock on|موعد الفتح',`<input id="unlock" type="datetime-local" ${kind==='stars'?'':'required'}>`)+small((kind==='stars'?t('Leeg = direct. |Blank = now. |فارغ = فوراً '):'')+Intl.DateTimeFormat().resolvedOptions().timeZone):'')+
 (kind==='letter'?field('Extra zin (optioneel)|Optional extra line|جملة إضافية اختيارية','<textarea id="letter" maxlength="800"></textarea>')+small('Iedereen met de speellink kan straks de brief lezen.|Anyone with the play link can read it after unlocking.|كل مين معه الرابط بيقدر يقرأها بعد الفتح'):'')+
 (kind==='vote'?field('2–10 namen, één per regel|2–10 names, one per line|٢–١٠ أسماء، كل اسم بسطر','<textarea required id="names" maxlength="250"></textarea>'):'')+
 songField(true)+small('Bewaar straks je privélink voor je resultaten.|Keep your private link for results.|احتفظ برابط النتائج الخاص فيك'),
 'Kies je antwoorden|Pick your answers|اختار إجاباتك'))
 submit(()=>{
 const b={action:'create',youtube:val('youtube'),kind,name:val('name'),size:['winter','day'].includes(kind)?5:sets[kind]?+val('size'):0,answers:[]}
 if(b.youtube){
   let u
   try{u=new URL(b.youtube)}catch{return warn('youtube')}
   const host=u.hostname.replace(/^www\./,'')
   const id=host==='youtu.be'?u.pathname.slice(1):['youtube.com','m.youtube.com','music.youtube.com'].includes(host)?(u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)\/?$/)?.[1]):null
   if(u.protocol!=='https:'||u.port||u.username||u.password||!id||!/^[\w-]{11}$/.test(id))return warn('youtube')
 }
 if(timed)b.unlock=val('unlock')?new Date(val('unlock')).getTime():0
 if(kind==='letter')b.letter=val('letter')
 if(kind==='vote')b.names=val('names').split(/\n/).map(x=>x.trim()).filter(Boolean)
 if(b.size){
   if(kind==='vote'&&(b.names.length<2||b.names.length>10||new Set(b.names).size!==b.names.length||b.names.some(n=>!n||n.length>24)))return warn('invalid')
   const pool=sets[kind].map((_,i)=>i)
   b.order=kind==='day'?pool.slice():kind==='quiz'?[pool.shift()]:[]
   while(b.order.length<b.size)b.order.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
   round(b,b)
 }else{
   b.extra=b.letter
   b.picks=[]
   personalise(b)
 }
 })
}
function publish(b){
 request(b,({id,secret})=>{
 save(id,{secret,kind:b.kind,name:b.name})
 go('manage/'+id)
 })
}
function question(g,i){
 if(!i&&g.custom)return [g.custom,...g.options]
 const idx=g.order?.[i]??i
 const a=sets[g.kind][idx].split(';').map(t)
 if(g.kind==='quiz'&&idx===7)return [a[0],...['Blauw|Blue|أزرق','Zwart|Black|أسود','Roze|Pink|زهري','Groen|Green|أخضر'].map(t)]
 if(g.kind==='match'&&idx===7)return [a[0],t('Zoet|Sweet|حلو'),t('Zout|Salty|مالح')]
 if(g.kind==='flags')a.push(t('🟢 Prima|🟢 Fine|🟢 عادي'),t('🟡 Twijfel|🟡 Unsure|🟡 محتار'),t('🔴 Red flag|🔴 Red flag|🔴 خط أحمر'))
 if(g.kind==='vote')a.push(...g.names)
 return a
}
function round(g,b){
 const i=b.answers.length,own=b.action==='create'
 if(i===g.size){
 if(!own)return finish(g,b)
 screen(intro(g.kind)+small('Klaar om te delen?|Ready to share?|جاهز تشارك؟')+button('publish','Maak link|Create link|إنشاء رابط')+button('back','Terug|Back|رجوع','soft'))
 click('#publish',()=>publish(b))
 click('#back',()=>{b.answers.pop();round(g,b)})
 return
 }
 const [q,...opts]=question(g,i)
 screen((['vote','flags'].includes(g.kind)?`<div class="art mini">${cover(g.kind)}</div>`:'')+`<b>${own?t('Jouw keuze|Your pick|اختيارك'):esc(g.name)} · ${i+1}/${g.size}</b><progress value="${i+1}" max="${g.size}"></progress><h1>${esc(q)}</h1>`+choices(!i&&g.custom?'legacy':g.kind,g.order?.[i]??i,opts)+(i?button('back','Terug|Back|رجوع','quiet'):''))
 bindChoices(opts,j=>{b.answers.push(j);round(g,b)})
 if(i)click('#back',()=>{b.answers.pop();round(g,b)})
}
function countdown(g,refresh){
 const start=Date.now()
 const tick=()=>{
 const remaining=Math.ceil((g.unlock-g.now-(Date.now()-start))/1000)
 if(remaining<=0){clearInterval(timer);refresh();return}
 $('#clock').textContent=[Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60].map(n=>String(n).padStart(2,'0')).join(' : ')
 }
 timer=setInterval(tick,1000);tick()
}
const locked=g=>`${landscape("lake")}<p>${date(g.unlock)}</p><strong dir="ltr" id="clock"></strong>${small('dagen · uren · minuten · seconden|days · hours · minutes · seconds|أيام · ساعات · دقائق · ثواني')}`
function play(g){
 musicKind=g.kind
 let head=intro(g.kind)+decorations(g)+`<h2 dir="auto">${esc(g.name)}</h2>`
 if(g.kind==='day')head+=small(dayIntro)
 if(g.closed)return screen(head+small(errors.closed))
 if(!g.locked&&['hug','letter'].includes(g.kind))return openMail(g)
 if(g.locked)head+=locked(g)
 if(g.kind==='letter'){screen(head);countdown(g,route);return}
 if(g.kind==='pet')head+=video('dance')+`<b>Lv. ${1+Math.floor(g.days/3)} · × ${g.food}</b>`
 screen(head+form(person(),g.size?'Spelen|Play|العب':'Verder|Next|كمّل'))
 if(g.locked)countdown(g,route)
 submit(()=>{
 const b={id:g.id,name:val('name'),action:'send',answers:[]}
 if(g.size)round(g,b)
 else finish(g,b)
 })
}
async function resize(file){
 if(!file)return ''
 if(file.size>12000000||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error()
 const img=await createImageBitmap(file)
 const canvas=document.createElement('canvas'),s=Math.min(1,600/Math.max(img.width,img.height))
 canvas.width=Math.max(1,Math.round(img.width*s));canvas.height=Math.max(1,Math.round(img.height*s))
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close()
 for(const q of [.79,.55,.32]){
 const photo=canvas.toDataURL('image/jpeg',q)
 if(photo.length<135000)return photo
 }
 throw Error()
}
const prompts={
 birthday:['Wat wens je mij?|Make a wish for me|شو بتتمنالي؟','Onze mooiste herinnering?|Our best memory?|أحلى ذكرى بيناتنا؟','Wat doen we dit jaar samen?|Our plan this year?|شو منعمل سوا هالسنة؟'],
 stars:['Geef me een compliment|Leave a compliment|احكيلي كلمة حلوة','Wat durfde je nooit te zeggen?|Something you never told me?|شو ما قدرت تقلي؟','Onze grappigste herinnering?|Funniest memory?|أضحك موقف بيناتنا؟'],
 pet:['Waar werd je vandaag blij van?|What made you smile today?|شو فرحك اليوم؟','Wat gaan we morgen doen?|Plans for tomorrow?|شو منعمل بكرا؟','Welk liedje past bij ons?|Our song?|شو أغنيتنا؟']
}
function finish(g,b){
 const qs=prompts[g.kind]
 const icons={birthday:['🎁','🌹','🎈'],stars:['⭐','🌙','☄️'],pet:['🍓','🍯','🍪']}[g.kind]
 screen(intro(g.kind)+form((icons?field('Kies er één|Pick one|اختار واحد',`<select id="gift">${icons.map((icon,j)=>`<option value="${icon}" ${g.picks?.at(-1)===j?'selected':''}>${t(qs[j])}</option>`).join('')}</select>`):'')+
 field(qs?'Je bericht|Your message|رسالتك':'Berichtje? Mag ook leeg blijven.|Optional note|رسالة اختيارية',`<textarea id="msg" maxlength="600" ${qs?'required':''}></textarea>`)+
 songField(false)+field('Foto toevoegen · optioneel|Photo · optional|صورة اختيارية','<input id="pic" type="file" accept="image/jpeg,image/png,image/webp"><img hidden id="preview" alt="">')+
 small('De maker ziet je naam, antwoorden en bijlagen.|The creator sees your name, answers and attachments.|صاحب اللعبة بيشوف اسمك وإجاباتك ومرفقاتك')+
 (g.size?button('back','Terug|Back|رجوع','quiet'):''),
 g.size?'Verstuur & bekijk uitslag|Send & see result|ابعت وشوف النتيجة':'Verstuur|Send|إرسال'))
 $('#pic').onchange=()=>{
   const preview=$('#preview')
   if(preview.src)URL.revokeObjectURL(preview.src)
   const file=$('#pic').files[0]
   preview.hidden=!file
   if(file)preview.src=URL.createObjectURL(file)
 }
 if(g.size)click('#back',()=>{b.answers.pop();round(g,b)})
 submit(async()=>{
 b.youtube=val('youtube');b.message=val('msg');b.gift=icons?val('gift'):''
 if(g.kind==='pet')b.player=localStorage.bearPlayer|| (localStorage.bearPlayer=crypto.randomUUID())
 try{b.photo=await resize($('#pic').files[0])}catch{return warn('photo')}
 request(b,r=>result(g,r,b))
 })
}
const times=['10:00','12:00','15:00','18:00','20:30']
function itinerary(plan){
 if(!plan)return ''
 return `<ol class="itinerary">${plan.map((v,i)=>`<li style="--step:${i}">${photo('day',i,v)}<time dir="ltr">${times[i]}</time><strong>${t(sets.day[i].split(';')[v+1])}</strong></li>`).join('')}</ol>`
}
function result(g,r,b){
 musicKind=r.score!==undefined&&r.score/g.size<.6?"rain":g.kind
 const scored=r.score!==undefined,n=r.score/g.size
 const clip=scored
   ? n===1?'together':n<.6?'goodbye':n>=.8?'champions':'dance'
   : ({birthday:'surprise',letter:'surprise',stars:'surprise',vote:'champions',pet:'hug'}[g.kind]||'dance')
 const msg=!scored?g.locked?'Veilig ingepakt! 🤫|Sealed up! 🤫|خبّيناها منيح 🤫':'Verstuurd! 💌|Sent! 💌|وصلت 💌':n===1?'Twee beren, één brein!|Two bears, one brain!|دبّين وعقل واحد!':n<.6?g.kind==='quiz'?'Ik pak mijn koffers… 🥲|I’m packing my bags… 🥲|خلص عم لمّ غراضي 🥲':'Tegenpolen!|Opposites!|عكس بعض!':'Jij mag blijven! 🫶|You can stay! 🫶|خلص بتضل معنا 🫶'
 const label=scored?(['quiz','winter'].includes(g.kind)?r.score+'/'+g.size:Math.round(n*100)+'%'):''
 const shared=r.same>=0&&g.kind==='match'?question(g,r.same):null
 const pair=shared?`<div class="together">${t('Allebei gekozen|You both picked|اتنينكن اخترتوا')}<strong>${esc(shared[b.answers[r.same]+1])}</strong></div>`:''
 const surprise=r.treat?`<details class="reveal"><summary>${t('Open je verrassing van|Open a surprise from|افتح مفاجأة من')} ${esc(g.name)}</summary>${track(r.treat)}</details>`:''
 if(g.kind==='day'){
   musicKind='day'
   screen(`<h1>${title('day')}</h1><b dir="auto">${esc(g.name)} &amp; ${esc(b.name)}</b>${itinerary(r.plan)}${small(r.score+'/5 '+t('keer hetzelfde gekozen|matching picks|اختيارات متطابقة'))}${surprise}`+button('plan','Deel het dagplan|Share our plan|شارك الخطة')+`<a class="soft gameLink" href="#new/duel">${cover('duel')}${title('duel')} ↗</a>`)
   click('#plan',()=>share(base+'#new/day',[title('day'),...r.plan.map((v,i)=>times[i]+' · '+t(sets.day[i].split(';')[v+1]))].join('\n')))
   notes([523,659,784,1047]);celebrate()
   return
 }
 const rematch=['quiz','winter','match','flags'].includes(g.kind)&&!g.custom
 const next={winter:'stars',quiz:'duel',birthday:'stars',stars:'letter',letter:'birthday',vote:'quiz',pet:'stars',match:'day',flags:'vote'}[g.kind]
 screen(video(clip)+`<h1>${label} ${t(msg)}</h1>`+pair+surprise+(window.speechSynthesis?button('say','🔊 Laat Bruno praten|🔊 Hear Bruno|🔊 اسمع برونو','soft'):'')+(scored?button('share','Deel score|Share score|شارك النتيجة'):'')+(rematch?button('reverse','Daag terug uit · zelfde vragen|Challenge back · same questions|تحدّي بنفس الأسئلة','soft'):`<a href="#new/${g.kind}" class="primary">${t('Maak je eigen spel|Make your own|اعمل لعبتك')}</a>`)+`<a class="gameLink soft"  href="#new/${next}">${cover(next)}${t('Speel ook|Try next|جرّب كمان')} · ${title(next)} ↗</a>`)
 if(rematch)click('#reverse',()=>{
   // Only carry over the public question sequence. Never copy a reply or attachment.
   const own={action:'create',kind:g.kind,size:g.size,name:b.name,order:g.order||Array.from({length:g.size},(_,i)=>i),answers:[]}
   musicKind=g.kind
   round(own,own)
 })
 if($('#say'))click('#say',()=>{if(mute())$('#sound').click();speak(msg)})
 if(clip!=='goodbye')celebrate()
 notes(clip==='goodbye'?[440,392,330,247]:[523,659,784,1047,784,1047])
 if(scored)click('#share',()=>share(invitation(g.id),''+label+' · '+title(g.kind)))
}
async function share(url,text){
 try{
 if(navigator.share)return await navigator.share({text,url})
 await navigator.clipboard.writeText(text+' '+url)
 $('#alert').textContent=t('Gekopieerd!|Copied!|تم النسخ!')
 }catch(e){if(e.name!=='AbortError')prompt(t('Kopieer|Copy|انسخ'),text+' '+url)}
}
function dashboard(){
 screen(`<h1>${t('Mijn links|My links|روابطي')}</h1>`+small('Op dit apparaat|On this device|على هالجهاز')+Object.entries(mine()).reverse().map(([id,m])=>`<a class="soft gameLink" href="#manage/${id}">${cover(m.kind)} ${title(m.kind)} · ${esc(m.name)}</a>`).join('')+`<a class="primary" href="#home">+ ${t('Nieuw spel|New game|لعبة جديدة')}</a>`)
}
function detail(g,r,i){
 const answers=r.answers.map((v,j)=>{
 const [q,...opts]=question(g,j)
 return `<p>${esc(q)}<br><strong>${esc(opts[v])}</strong> ${g.key?g.key[j]===v?'✓':' → '+esc(opts[g.key[j]]):''}</p>`
 }).join('')
 const rank=g.key&&g.kind!=='day'?g.rows.findIndex(other=>other.score===r.score)+1:i+1
 return `<details><summary>${'#'+rank} ${esc(r.name)} ${g.key?' · '+r.score+'/'+g.size:''}</summary>
 <p dir="auto">${esc(r.message)}</p>${itinerary(r.plan)}${track(r.track)}${r.photo?`<img loading="lazy" src="${esc(r.photo)}" alt="📷">`:''}${answers}
 ${button('remove'+i,'Verwijderen|Remove|حذف','quiet')}</details>`
}
function album(g,index){
 const r=g.rows[index],total=g.rows.length
 const position=(index+1)+' / '+total
 screen(`<b>${position}</b><article class="memory">${r.photo?`<img src="${esc(r.photo)}" alt="">`:cover(g.kind)}<h2 dir="auto">${esc(r.name)}</h2><p dir="auto">${esc(r.message)}</p>${r.score==null?'':`<strong>${r.score}/${g.size}</strong>`}${track(r.track)}</article>`+
 (total>1?button('next','Volgende herinnering|Next memory|الذكرى التالية'):'')+button('done','Terug|Back|رجوع','soft'))
 if(total>1)click('#next',()=>album(g,(index+1)%total))
 click('#done',()=>manage(g))
 notes([392,523,659])
}
function highlights(g){
 if(!g.key||g.kind==='day'||!g.rows.length)return ''
 const counts=g.key.map((v,i)=>g.rows.reduce((a,r)=>a+Number(r.answers[i]===v),0))
 const total=counts.reduce((a,v)=>a+v,0)
 const avg=Math.round(100*total/(g.size*g.count))
 const i=counts.indexOf(Math.min(...counts))
 const quiz=['winter','quiz'].includes(g.kind)
 const found=counts[i]
 return `<section class="recap"><strong>${avg}%</strong> ${t(quiz?'gemiddeld goed|correct on average|متوسط الإجابات الصح':'gemiddelde match|average match|متوسط التطابق')}
 ${found===g.count?small('Iedereen koos hetzelfde!|Everyone agreed!|كلكن اخترتوا نفس الشي!'):`<p>${t(quiz?'Moeilijkste vraag|Toughest question|أصعب سؤال':'Minste overeenstemming|Least agreement|أقل اتفاق')} · ${found}/${g.count}</p><b>${esc(question(g,i)[0])}</b>`}</section>`
}
function manage(g){
 musicKind=g.kind
 const id=g.id,secret=mine()[id].secret,url=invitation(id)
 const action=(a,row)=>request({action:a,id,secret,row},out=>{
 if(out.deleted){save(id,null);go('mine')}else manage(out)
 })
 let content=''
 if(g.locked)content=locked(g)+small('Bruno bewaakt je cadeaus. 🤫|Bruno is guarding your gifts. 🤫|برونو عم يحرس هداياك 🤫')
 else{
 if(g.kind==='birthday')content+=video('cake')+button('party','🎉 Feestje!|🎉 Party!|🎉 يلا نحتفل','soft')
 if(g.kind==='stars'&&g.count)content+='<div class="sky">'+g.rows.map((r,i)=>`<button type="button" id="star${i}" aria-label="${i+1}">${tile(115)}</button>`).join('')+'</div>'
 if(g.treat)content+=track(g.treat)
 const songs=g.rows.filter(row=>row.track)
 if(songs.length)content+=`<details><summary>${t('Onze mixtape|Our mixtape|أغانينا')} · ${songs.length}</summary>${songs.map(row=>`<p dir="auto">${esc(row.name)}</p>${track(row.track)}`).join('')}</details>`
 if(g.rows.length)content+=button('album','Open herinneringen|Open memories|افتح الذكريات','soft')
 if(g.letter)content+=`<blockquote>${esc(g.letter)}</blockquote>`
 if(g.kind==='vote'&&g.count)content+=Array.from({length:g.size},(_,i)=>{
 const votes=g.names.map((n,j)=>[n,g.rows.filter(r=>r.answers[i]===j).length]).sort((a,b)=>b[1]-a[1])
 return `<p>${esc(question(g,i)[0])}<br>${votes.filter(v=>v[1]===votes[0][1]).map(v=>esc(v[0])).join(' & ')} · ${votes[0][1]}/${g.count}</p>`
 }).join('')
 content+=highlights(g)
 const last=localStorage['bearSeen:'+id]
 const newest=g.rows.findLast(r=>r.message)
 if(newest&&last!==newest.id){
   content+=`<div role="status" class="freshMail"><b>${t('Nieuwe post van|New mail from|رسالة جديدة من')} <bdi>${esc(newest.name)}</bdi></b></div>`
   localStorage['bearSeen:'+id]=newest.id
 }
 if(g.key)g.rows.sort((a,b)=>b.score-a.score)
 content+=g.rows.map((r,i)=>detail(g,r,i)).join('')
 }
 screen((g.kind==='hug'?cover('hug')+'<h1>'+t('Knuffel voor|Hug for|حضن لـ')+' <bdi>'+esc(g.to)+'</bdi></h1>':intro(g.kind))+decorations(g)+`<h2>${esc(g.name)}</h2>`+
 (g.closed?small(errors.closed):button('share',g.kind==='hug'?'Deel je knuffel|Share your hug|شارك الحضن':'Stuur naar vrienden|Invite friends|ابعت لرفقاتك')+`<input aria-label="URL" dir="ltr" readonly value="${url}">`)+
 button('backup','🔑 Bewaar privélink|🔑 Save private link|🔑 احفظ الرابط الخاص','soft')+
 small('Met de privélink kun je alles beheren. Houd hem geheim.|Private link gives full control. Keep it secret.|الرابط الخاص بيعطي تحكم كامل، لا تشاركه')+
 `<h2>${g.count} ${t('reacties|replies|ردود')}</h2>${content}`+
 button('refresh','↻ Vernieuwen|↻ Refresh|↻ تحديث','soft')+
 button('close',g.kind==='hug'&&!g.closed?'Link uitzetten|Disable link|إيقاف الرابط':g.closed?'Heropen|Reopen|إعادة الفتح':'Stop reacties|Pause replies|وقف الردود','quiet')+
 button('delete',g.kind==='hug'?'Knuffel wissen|Delete hug|حذف الحضن':'Spel wissen|Delete game|حذف اللعبة','quiet'))
 if($('#album'))click('#album',()=>album(g,0))
 if($('#party'))click('#party',()=>{celebrate();notes([392,523,659,784,880,784,659,523,587,659,784,1047])})
 if($('.sky'))g.rows.forEach((r,i)=>click('#star'+i,()=>{
 const detail=$('#remove'+i).closest('details')
 detail.open=true;detail.scrollIntoView({block:'center'});notes([659,880])
 }))
 if(!g.closed)click('#share',()=>share(url,g.name+' · '+t(inviteCopy[g.kind])))
 click('#backup',()=>prompt(t('Privélink — bewaar voor jezelf|Private link — keep secret|الرابط الخاص، خليه إلك'),base+'#restore/'+id+'/'+secret))
 click('#refresh',()=>action('manage'))
 click('#close',()=>action('toggle'))
 const sure=()=>confirm(t('Definitief verwijderen?|Delete permanently?|حذف نهائي؟'))
 click('#delete',()=>{if(sure())action('delete')})
 if(g.locked)countdown(g,route)
 else g.rows.forEach((r,i)=>click('#remove'+i,()=>{if(sure())action('remove',r.id)}))
}
function route(){
 const [page,id,key]=location.hash.slice(1).split('/')
 if(page==='new'&&id==='duel'){
   musicKind='duel'
   return startDuel({screen,t,button,click,notes,tile,video,celebrate,share,base},key)
 }
 if(page==='new'&&id==='hug')return makeHug()
 if(page==='mine')return dashboard()
 if(page==='new'&&Object.hasOwn(games,id))return create(id)
 if(!['play','manage','restore'].includes(page))return home()
 screen(`<div class="art">${tile(50)}</div>`)
 if(page==='play')return request({action:'play',id},play)
 const secret=page==='restore'?key:mine()[id]?.secret
 request({action:'manage',id,secret},g=>{
 if(page==='restore'){
 save(id,{name:g.name,kind:g.kind,secret})
 history.replaceState(null,'','#manage/'+id)
 }
 manage(g)
 })
}
window.addEventListener('hashchange',route)

const photoMap={
 day:[148,152,36,156,[16,17,18,56]],
 winter:[128,132,136,140,[7,9,10,11]],
 quiz:[0,4,8,12,16,20,24,64,28,32,36,40,44,68,72,76,80,84,88,92],
 match:[96,98,100,102,104,106,108,110,120,[91,17],[0,1],[8,9],[20,21],[36,38],[40,41],[12,14],[33,10],[44,28],[16,42],[11,34]],
 birthday:[36,[16,17,18,8],[61,63,62]],
 stars:[[56,57,58],[115,119,58]],
 letter:[[54,125,124],[52,31,126],[28,125,127]],
 pet:[[8,9,11],116]
}
function photo(kind,i,j){
 if(kind==='flags')return tile(112+j)
 
 const row=photoMap[kind]?.[i]
 const n=Array.isArray(row)?row[j]:row==null?null:row+j
 if(n==null)return ''
 return tile(n)
}
function tile(n){
 return `<span class="tile" style="background-image:url(/bear/set${Math.floor(n/16)}.webp);background-position:${n%4*100/3}% ${Math.floor(n%16/4)*100/3}%"></span>`
}
function choices(kind,index,opts){
 return `<div class="choices tiles">${opts.map((o,j)=>{
 const pic=photo(kind,index,j)
 const label=o
 return `<button type="button" class="soft pick" id="a${j}">${pic}<span>${esc(label)}</span></button>`
 }).join('')}</div>`
}
function bindChoices(opts,next){
 let selected=false
 opts.forEach((_,j)=>click('#a'+j,()=>{
   if(selected)return
   selected=true
   notes([523,659,784,880].slice(j%4,j%4+2))
   const el=$('#a'+j)
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return next(j)
   el.classList.add('picked')
   setTimeout(()=>{if(el.isConnected)next(j)},205)
 }))
}
function personalise(b){
 const list=cards[b.kind],i=b.picks.length
 if(i===list.length){
   const lines=b.picks.map((v,k)=>t(list[k].split(';')[v+1]))
   if(b.kind==='letter')b.letter=[lines[0],lines[1],b.extra,lines[2]].filter(Boolean).join('\n')
   screen(intro(b.kind)+`<blockquote>${esc(b.letter||lines.join(' · '))}</blockquote>`+button('publish','Maak link|Create link|إنشاء رابط')+button('back','Terug|Back|رجوع','soft'))
   click('#publish',()=>publish(b))
 }else{
   const [q,...opts]=list[i].split(';').map(t)
   screen(`<b>${title(b.kind)} · ${i+1}/${list.length}</b><progress value="${i+1}" max="${list.length}"></progress><h1>${esc(q)}</h1>`+choices(b.kind,i,opts)+(i?button('back','Terug|Back|رجوع','quiet'):''))
   bindChoices(opts,j=>{b.picks.push(j);personalise(b)})
 }
 if(i)click('#back',()=>{b.picks.pop();personalise(b)})
}
function decorations(g){
 if(!g.picks)return ''
 const lines=g.picks.map((v,i)=>t(cards[g.kind][i].split(';')[v+1]))
 return `<div class="decor sky${g.kind}${g.picks[0]}">${photo(g.kind,0,g.picks[0])}${lines.map(esc).join(' · ')}</div>`
}



let soundtrack,started=false,playingIndex=-1
function mixChoice(){
 return Number(localStorage.mixChoice??(localStorage.bearMusic==='off'?4:0))
}
let stopAir
function syncMusic(){
 const enabled=mixChoice()!==4&&!mute()
 const btn=$('#music')
 if(btn)btn.textContent=enabled?'♫':'♩'
 if(stopAir&&(!$('#season')||!enabled||document.hidden||$('#theatre')?.open||mixChoice())){stopAir();stopAir=null}
 if(!enabled||document.hidden||!started||$('#theatre')?.open){
   soundtrack?.pause()
   return
 }
 if($('#season')&&!mixChoice()&&!stopAir&&audio)stopAir=ambience(audio,period())
 const index=mixChoice()?mixChoice()-1:$('#season')?[0,2,0,1][period()]:musicKind==='hug'?1:({day:2,duel:0,winter:2,birthday:2,pet:2,vote:2,stars:1,letter:1,rain:1}[musicKind]??0)
 if(index!==playingIndex){
   soundtrack?.pause()
   soundtrack=new Audio('/bear/theme'+index+'.mp3')
   soundtrack.loop=true
   soundtrack.volume=.34
   playingIndex=index
 }
 if(soundtrack.paused)soundtrack.play().catch(()=>{})
}
document.addEventListener('click',e=>{
 if(e.target.closest('button,a')&&!e.target.closest('.cinema,#premiere'))started=true
 if(!e.target.closest('#music,#mix')&&$('#mix')){
   $('#mix').hidden=true
   $('#music').setAttribute('aria-expanded','false')
 }
 syncMusic()
})
document.addEventListener('visibilitychange',syncMusic)
let mood=Object.hasOwn(themes,localStorage.bearMood)?localStorage.bearMood:localStorage.bearWinter==='off'?'plain':'auto'
const activeMood=()=>mood==='auto'?season():mood
function selectMood(value){
 mood=localStorage.bearMood=value
 document.body.setAttribute('data-mood',activeMood())
 winter.set(activeMood()==='winter')
}
const winter=winterScene({t,notes,tile,celebrate,initial:activeMood()==='winter',onToggle:on=>{
 selectMood(on?'winter':'plain')
 if($('#season'))home()
}})
selectMood(mood)
route()
