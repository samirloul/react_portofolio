import './bear.css'
import {sets,cards} from './questions.mjs'

const $=s=>document.querySelector(s)
const root=$('#root')
const langs=['nl','en','ar']
let lang=localStorage.bearLang||navigator.language.slice(0,2)
if(!langs.includes(lang))lang='en'
const t=s=>s.split('|')[langs.indexOf(lang)]??s.split('|')[0]
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const games={
 quiz:['🧠','Ken je mij?|Know me?|قديش بتعرفني؟','Raad mijn favorieten|Guess my favourites|خمّن شو بحب','#ffe1a3'],
 birthday:['🎂','Jarig!|Birthday box|عيد ميلادي','Pak straks je wensen uit|Unwrap wishes later|افتح أمنياتك بوقتها','#ffd2df'],
 match:['💞','Onze match|Our match|قديش منشبه بعض؟','Kiezen we hetzelfde?|Same answers?|منختار نفس الشي؟','#e1d6ff'],
 stars:['🌟','Mijn sterren|My stars|نجومي','Elke ster is een bericht|A note in every star|رسالة بكل نجمة','#c9e6ff'],
 vote:['🏆','Wie van ons?|Who would…?|مين فينا؟','Stem op je vrienden|Vote with friends|صوّت لرفقاتك','#ffdab9'],
 flags:['🚩','Red flag?','Vergelijk je grenzen|Compare your takes|قارنوا آراءكن','#ccecd6'],
 letter:['💌','Open op…|Open on…|افتح بتاريخ…','Een brief voor later|A letter for later|رسالة لبعدين','#ffced2'],
 pet:['🧸','Onze beer|Our bear|دبدوبنا','Voer Bruno elke dag|Feed Bruno daily|طعمي برونو كل يوم','#f4e3ba']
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
const title=k=>t(games[k][1])
const intro=k=>`<div class="big">${games[k][0]}</div><h1>${title(k)}</h1>`
const video=k=>`<video muted playsinline loop ${matchMedia('(prefers-reduced-motion: reduce)').matches?'controls':'autoplay'} poster="/bear/friends.webp" src="/bear/${k}.mp4"></video>`
const date=n=>new Date(n).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short'})
const invitation=id=>base+'#play/'+id
function screen(body,wide=false){
 clearInterval(timer)
 window.speechSynthesis?.cancel()
 document.documentElement.lang=lang
 document.documentElement.dir=lang==='ar'?'rtl':'ltr'
 document.title='Bearly Friends 🐻'
 root.innerHTML=`<header><a href="#home" class="brand"><i>🐻</i> Bearly Friends</a>
 <button id="music" aria-label="${t('Muziek|Music|موسيقى')}" aria-pressed="${localStorage.bearMusic!=='off'&&!mute()}">${localStorage.bearMusic==='off'||mute()?'♩':'♫'}</button>
 <button id="theme"  aria-label="${t('Thema|Theme|المظهر')}">◐</button>
 <button id="sound" aria-label="${t('Geluid|Sound|الصوت')}">${mute()?'🔇':'🔊'}</button>
 <select aria-label="Language" id="lang">${langs.map(l=>`<option value="${l}" ${l===lang?'selected':''}>${l.toUpperCase()}</option>`).join('')}</select></header>
 <main class="${wide?'wide':'panel'}">${body}<div role="status" id="alert"></div></main>
 <footer><a href="#home">⌂ ${t('Spelen|Play|العب')}</a><a href="#mine">💌 ${t('Mijn games|My games|ألعابي')}</a></footer>`
 $('#lang').onchange=e=>{localStorage.bearLang=lang=e.target.value;route()}
 click('#music',()=>{
   const on=localStorage.bearMusic==='off'||mute()
   localStorage.bearMusic=on?'on':'off'
   if(on&&mute())$('#sound').click()
   syncMusic()
 })
 click('#sound',()=>{localStorage.bearMute=mute()?'0':'1';if(mute())window.speechSynthesis?.cancel();$('#sound').textContent=mute()?'🔇':'🔊';notes([660,880]);syncMusic()})
 click('#theme',()=>{localStorage.bearTheme=document.body.classList.toggle('dark')?'dark':''})
 scrollTo(0,0)
}
document.body.classList.toggle('dark',localStorage.bearTheme==='dark')
document.addEventListener('click',e=>{if(e.target.closest('button,a')&&!e.target.closest('.pick'))notes([625])})
function home(){
 screen(`<section class="hero"><div><b>BRUNO & LUNA</b><h1>${t('Jij, ik & een spelletje?|You, me & a game?|أنا وإنت ولعبة؟')}</h1>
 ${small('Kies een spel en stuur je link. Geen account nodig.|Pick a game. Send the link. No signup.|اختار لعبة وابعت الرابط بلا تسجيل.')}
 <a class="primary" href="#new/quiz">${t('Start een quiz|Start a quiz|ابدأ تحدّي')} ↗</a></div>
 <img src="/bear/friends.webp" alt="Bruno & Luna"></section>
 <div class="row"><h2>${t('Kies je spel|Pick a game|اختار لعبتك')}</h2><a href="#mine">${t('Mijn games|My games|ألعابي')} ↗</a></div>
 <div class="grid">${Object.entries(games).map(([k,[emoji,label,sub,color]])=>`<a href="#new/${k}" style="background:${color}"><span>${emoji}</span><strong>${t(label)}</strong><small>${t(sub)}</small></a>`).join('')}</div>`,true)
}
const count=()=>field('Ronde|Round|الجولة',`<select id="size"><option value="5">${t('5 vragen · snel|5 questions · quick|٥ أسئلة سريعة')}</option><option value="10">${t('10 vragen|10 questions|١٠ أسئلة')}</option><option value="20">${t('20 vragen|20 questions|٢٠ سؤال')}</option></select>`)
function create(kind){
 const timed=['birthday','letter','stars'].includes(kind)
 musicKind=kind
 screen(intro(kind)+form(person()+(sets[kind]?count():'')+
 (timed?field('Openen op|Unlock on|موعد الفتح',`<input id="unlock" type="datetime-local" ${kind==='stars'?'':'required'}>`)+small((kind==='stars'?t('Leeg = direct. |Blank = now. |فارغ = فوراً '):'')+Intl.DateTimeFormat().resolvedOptions().timeZone):'')+
 (kind==='letter'?field('Extra zin (optioneel)|Optional extra line|جملة إضافية اختيارية','<textarea id="letter" maxlength="800"></textarea>')+small('Iedereen met de speellink kan straks de brief lezen.|Anyone with the play link can read it after unlocking.|كل مين معه الرابط بيقدر يقرأها بعد الفتح'):'')+
 (kind==='vote'?field('2–10 namen, één per regel|2–10 names, one per line|٢–١٠ أسماء، كل اسم بسطر','<textarea required id="names" maxlength="250"></textarea>'):'')+
 small('Bewaar straks je privélink voor je resultaten.|Keep your private link for results.|احتفظ برابط النتائج الخاص فيك'),
 'Kies je antwoorden|Pick your answers|اختار إجاباتك'))
 submit(()=>{
 const b={action:'create',kind,name:val('name'),size:sets[kind]?+val('size'):0,answers:[]}
 if(timed)b.unlock=val('unlock')?new Date(val('unlock')).getTime():0
 if(kind==='letter')b.letter=val('letter')
 if(kind==='vote')b.names=val('names').split(/\n/).map(x=>x.trim()).filter(Boolean)
 if(b.size){
   if(kind==='vote'&&(b.names.length<2||b.names.length>10||new Set(b.names).size!==b.names.length||b.names.some(n=>!n||n.length>24)))return warn('invalid')
   const pool=sets[kind].map((_,i)=>i)
   b.order=kind==='quiz'?[pool.shift()]:[]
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
 const a=sets[g.kind][g.order?.[i]??i].split(';').map(t)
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
 screen(`<b>${own?t('Jouw keuze|Your pick|اختيارك'):esc(g.name)} · ${i+1}/${g.size}</b><progress value="${i+1}" max="${g.size}"></progress><h1>${esc(q)}</h1>`+choices(!i&&g.custom?'legacy':g.kind,g.order?.[i]??i,opts)+(i?button('back','Terug|Back|رجوع','quiet'):''))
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
const locked=g=>`<p>🔒 ${date(g.unlock)}</p><strong dir="ltr" id="clock"></strong>${small('dagen · uren · minuten · seconden|days · hours · minutes · seconds|أيام · ساعات · دقائق · ثواني')}`
function play(g){
 musicKind=g.kind
 let head=intro(g.kind)+decorations(g)+`<h2 dir="auto">${esc(g.name)}</h2>`
 if(g.closed)return screen(head+small(errors.closed))
 if(g.locked)head+=locked(g)
 if(g.kind==='letter'){
 if(g.locked){screen(head);countdown(g,route);return}
 head+=`<blockquote dir="auto">${esc(g.letter)}</blockquote>`
 }
 if(g.kind==='pet')head+=video('dance')+`<b>Lv. ${1+Math.floor(g.days/3)} · 🍓 × ${g.food}</b>`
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
 screen(intro(g.kind)+form((icons?field('Kies er één|Pick one|اختار واحد',`<select id="gift">${icons.map((icon,j)=>`<option value="${icon}" ${g.picks?.at(-1)===j?'selected':''}>${icon} ${t(qs[j])}</option>`).join('')}</select>`):'')+
 field(qs?'Je bericht|Your message|رسالتك':'Berichtje? Mag ook leeg blijven.|Optional note|رسالة اختيارية',`<textarea id="msg" maxlength="600" ${qs?'required':''}></textarea>`)+
 field('Foto toevoegen · optioneel|Photo · optional|صورة اختيارية','<input id="pic" type="file" accept="image/jpeg,image/png,image/webp">')+
 small('De maker ziet je naam, antwoorden en bijlagen.|The creator sees your name, answers and attachments.|صاحب اللعبة بيشوف اسمك وإجاباتك ومرفقاتك')+
 (g.size?button('back','Terug|Back|رجوع','quiet'):''),
 g.size?'Verstuur & bekijk uitslag|Send & see result|ابعت وشوف النتيجة':'Verstuur|Send|إرسال'))
 if(g.size)click('#back',()=>{b.answers.pop();round(g,b)})
 submit(async()=>{
 b.message=val('msg');b.gift=icons?val('gift'):''
 if(g.kind==='pet')b.player=localStorage.bearPlayer|| (localStorage.bearPlayer=crypto.randomUUID())
 try{b.photo=await resize($('#pic').files[0])}catch{return warn('photo')}
 request(b,r=>result(g,r))
 })
}
function result(g,r){
 musicKind=r.score!==undefined&&r.score/g.size<.6?"rain":g.kind
 const scored=r.score!==undefined,n=r.score/g.size
 const clip=!scored?g.kind==='birthday'?'cake':'dance':n===1?'hug':n<.6?'rain':'dance'
 const msg=!scored?g.locked?'Veilig ingepakt! 🤫|Sealed up! 🤫|خبّيناها منيح 🤫':'Verstuurd! 💌|Sent! 💌|وصلت 💌':n===1?'Twee beren, één brein!|Two bears, one brain!|دبّين وعقل واحد!':n<.6?g.kind==='quiz'?'Ik pak mijn koffers… 🥲|I’m packing my bags… 🥲|خلص عم لمّ غراضي 🥲':'Tegenpolen!|Opposites!|عكس بعض!':'Jij mag blijven! 🫶|You can stay! 🫶|خلص بتضل معنا 🫶'
 const label=scored?(g.kind==='quiz'?r.score+'/'+g.size:Math.round(n*100)+'%'):''
 screen(video(clip)+`<h1>${label} ${t(msg)}</h1>`+(window.speechSynthesis?button('say','🔊 Laat Bruno praten|🔊 Hear Bruno|🔊 اسمع برونو','soft'):'')+(scored?button('share','Deel score|Share score|شارك النتيجة'):'')+`<a href="#new/${g.kind}" class="primary">${t('Maak je eigen spel|Make your own|اعمل لعبتك')}</a>`)
 if($('#say'))click('#say',()=>{if(mute())$('#sound').click();speak(msg)})
 if(clip!=='rain')celebrate()
 notes(clip==='rain'?[440,392,330,247]:[523,659,784,1047,784,1047])
 if(scored)click('#share',()=>share(invitation(g.id),'🐻 '+label+' · '+title(g.kind)))
}
async function share(url,text){
 try{
 if(navigator.share)return await navigator.share({text,url})
 await navigator.clipboard.writeText(text+' '+url)
 $('#alert').textContent=t('Gekopieerd!|Copied!|تم النسخ!')
 }catch(e){if(e.name!=='AbortError')prompt(t('Kopieer|Copy|انسخ'),text+' '+url)}
}
function dashboard(){
 screen(`<h1>💌 ${t('Mijn games|My games|ألعابي')}</h1>`+small('Op dit apparaat|On this device|على هالجهاز')+Object.entries(mine()).reverse().map(([id,m])=>`<a class="soft" href="#manage/${id}">${games[m.kind][0]} ${title(m.kind)} · ${esc(m.name)}</a>`).join('')+`<a class="primary" href="#home">+ ${t('Nieuw spel|New game|لعبة جديدة')}</a>`)
}
function detail(g,r,i){
 const answers=r.answers.map((v,j)=>{
 const [q,...opts]=question(g,j)
 return `<p>${esc(q)}<br><strong>${esc(opts[v])}</strong> ${g.key?g.key[j]===v?'✅':' → '+esc(opts[g.key[j]]):''}</p>`
 }).join('')
 return `<details><summary>${r.gift?esc(r.gift):'#'+(i+1)} ${esc(r.name)} ${g.key?' · '+r.score+'/'+g.size:''}</summary>
 <p dir="auto">${esc(r.message)}</p>${r.photo?`<img loading="lazy" src="${esc(r.photo)}" alt="📷">`:''}${answers}
 ${button('remove'+i,'Verwijderen|Remove|حذف','quiet')}</details>`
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
 if(g.kind==='stars'&&g.count)content+='<div class="sky">'+g.rows.map((r,i)=>`<button type="button" id="star${i}" aria-label="${i+1}">${esc(r.gift||'⭐')}</button>`).join('')+'</div>'
 if(g.letter)content+=`<blockquote>${esc(g.letter)}</blockquote>`
 if(g.kind==='vote'&&g.count)content+=Array.from({length:g.size},(_,i)=>{
 const votes=g.names.map((n,j)=>[n,g.rows.filter(r=>r.answers[i]===j).length]).sort((a,b)=>b[1]-a[1])
 return `<p>${esc(question(g,i)[0])}<br>🏆 ${votes.filter(v=>v[1]===votes[0][1]).map(v=>esc(v[0])).join(' & ')} · ${votes[0][1]}/${g.count}</p>`
 }).join('')
 if(g.key)g.rows.sort((a,b)=>b.score-a.score)
 content+=g.rows.map((r,i)=>detail(g,r,i)).join('')
 }
 screen(intro(g.kind)+decorations(g)+`<h2>${esc(g.name)}</h2>`+
 (g.closed?small(errors.closed):button('share','Stuur naar vrienden|Invite friends|ابعت لرفقاتك')+`<input aria-label="URL" dir="ltr" readonly value="${url}">`)+
 button('backup','🔑 Bewaar privélink|🔑 Save private link|🔑 احفظ الرابط الخاص','soft')+
 small('Met de privélink kun je alles beheren. Houd hem geheim.|Private link gives full control. Keep it secret.|الرابط الخاص بيعطي تحكم كامل، لا تشاركه')+
 `<h2>${g.count} ${t('reacties|replies|ردود')}</h2>${content}`+
 button('refresh','↻ Vernieuwen|↻ Refresh|↻ تحديث','soft')+
 button('close',g.closed?'Heropen|Reopen|إعادة الفتح':'Stop reacties|Pause replies|وقف الردود','quiet')+
 button('delete','Spel wissen|Delete game|حذف اللعبة','quiet'))
 if($('#party'))click('#party',()=>{celebrate();notes([392,523,659,784,880,784,659,523,587,659,784,1047])})
 if($('.sky'))g.rows.forEach((r,i)=>click('#star'+i,()=>{
 const detail=$('#remove'+i).closest('details')
 detail.open=true;detail.scrollIntoView({block:'center'});notes([659,880])
 }))
 if(!g.closed)click('#share',()=>share(url,'🐻 '+g.name+' · '+title(g.kind)))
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
 if(page==='mine')return dashboard()
 if(page==='new'&&Object.hasOwn(games,id))return create(id)
 if(!['play','manage','restore'].includes(page))return home()
 screen('<div class="big">🐻</div>')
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
 quiz:[0,4,8,12,16,20,24,null,28,32,36,40,44],
 match:[null,null,null,null,null,null,null,null,null,null,[0,1],[8,9],[20,21],[36,38],[40,41],[12,14],[33,10],[44,28],[16,42],[11,34]],
 birthday:[36,[16,17,18,8]],
 pet:[[8,9,11]]
}
function photo(kind,i,j){
 const row=photoMap[kind]?.[i]
 const n=Array.isArray(row)?row[j]:row==null?null:row+j
 if(n==null)return ''
 return `<span class="tile" style="background-image:url(/bear/set${Math.floor(n/16)}.webp);background-position:${n%4*100/3}% ${Math.floor(n%16/4)*100/3}%"></span>`
}
function choices(kind,index,opts){
 return `<div class="choices tiles">${opts.map((o,j)=>{
 const pic=photo(kind,index,j)
 const label=pic?o.replace(/^\S+ /u,x=>/\p{Extended_Pictographic}/u.test(x)?'':x):o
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


// Layer a quiet bass and a music-box melody. Sound starts on a user gesture.
const themes={
 quiz:[270,0,[0,4,7,12,9,7,4,null,2,5,9,12,11,7,2,null]],
 vote:[235,2,[7,7,null,4,9,null,7,4,0,4,7,null,12,9,7,null]],
 flags:[305,-2,[0,null,7,4,2,5,null,9,7,4,2,null,5,4,2,null]],
 match:[345,0,[4,7,11,12,null,9,7,4,5,9,12,16,14,null,11,7]],
 birthday:[245,5,[0,4,7,null,12,12,9,7,5,9,12,null,14,12,11,7]],
 stars:[430,3,[12,null,16,19,null,14,9,null,5,12,null,16,14,null,7,null]],
 pet:[280,0,[0,7,4,null,7,9,7,null,5,9,5,null,4,7,4,null]],
 letter:[420,-5,[4,null,7,12,11,null,9,4,5,9,null,12,7,4,2,null]],
 rain:[460,-3,[9,null,7,4,0,null,-3,null,5,4,2,null,0,null,-1,null]]
}
let beatTimer,bus,beat=0,previous
function playBeat(){
 if(!bus)return
 if(previous!==musicKind){beat=0;previous=musicKind}
 const [ms,key,melody]=themes[musicKind]||themes.quiz
 function tone(n,volume,duration){
   const o=audio.createOscillator(),v=audio.createGain(),now=audio.currentTime
   o.frequency.value=261.63*2**((n+key)/12)
   v.gain.setValueAtTime(.00001,now)
   v.gain.exponentialRampToValueAtTime(volume,now+.025)
   v.gain.exponentialRampToValueAtTime(.00001,now+duration)
   o.connect(v).connect(bus)
   o.start(now);o.stop(now+duration)
 }
 const note=melody[beat%16]
 if(note!=null){tone(note+12,.021,1.08);tone(note+24,.004,.38)}
 if(beat%4===0){
   const bass=[0,-3,-7,-5,0,-8,-7,-5][Math.floor(beat/4)%8]
   tone(bass-12,.034,ms*.006)
   tone(bass+7,.009,ms*.005)
 }
 beat++
 beatTimer=setTimeout(playBeat,ms)
}
function syncMusic(){
 const enabled=localStorage.bearMusic!=='off'&&!mute()
 const btn=$('#music')
 if(btn){btn.textContent=enabled?'♫':'♩';btn.setAttribute('aria-pressed',String(enabled))}
 if(!enabled||document.hidden||!musicKind){
   clearTimeout(beatTimer)
   if(bus){bus.disconnect();bus=null}
 }else if(audio&&!bus){
   bus=audio.createGain()
   bus.connect(audio.destination)
   playBeat()
 }
}
document.addEventListener('click',syncMusic)
document.addEventListener('visibilitychange',syncMusic)
route()

