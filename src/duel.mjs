// A challenge only shares the board number and move count.
const packs=[
 [144,145,146,147,124,125,126,127,49,50,51,55],
 [0,1,2,3,36,37,38,39,148,149,150,151],
 [8,9,10,11,56,57,58,120,121,135,152,155]
]
export function board(seed,pack,count){
 let state=seed
 function shuffle(items){
   const deck=items.slice()
   for(let i=deck.length-1;i>0;i--){
     state=(Math.imul(state,1664525)+1013904223)>>>0
     const j=Math.floor((state/4294967296)*(i+1))
     ;[deck[i],deck[j]]=[deck[j],deck[i]]
   }
   return deck
 }
 const ids=shuffle(packs[pack]).slice(0,count)
 return shuffle([...ids,...ids])
}
export function parseChallenge(code){
 const m=/^(\d{1,9})-([012])-([468])-(\d{1,5})$/.exec(code||'')
 if(!m||+m[4]<+m[3])return null
 return {seed:+m[1],pack:+m[2],count:+m[3],target:+m[4]}
}
export function startDuel(ui,code){
 const {screen,t,button,click,notes,tile,video,celebrate,share,base}=ui
 const challenge=parseChallenge(code)
 const names=['Bruno & Luna','Lekkers|Treats|حلويات','Op reis|Travel|سفر']
 const $=s=>document.querySelector(s)
 const movesLabel=t('beurten|turns|محاولات')
 const player=t('Speler|Player|اللاعب')
 const pairs=t('paren|pairs|أزواج')
 const title=t('Fotoduel|Photo duel|تحدي الصور')
 let {pack,count,seed,target}=challenge||{pack:0,count:6}
 let duo=false
 const fresh=()=>Math.floor(Math.random()*1e9)
 function menu(){
   const intro=challenge?t('Klop je vriend op precies hetzelfde bord.|Beat your friend on the same board.|تفوّق على رفيقك بنفس ترتيب الصور.'):t('Draai twee kaarten om. Vind alle paren in zo min mogelijk beurten.|Flip two cards. Find all pairs in as few turns as possible.|اقلب صورتين وطابق كل الأزواج بأقل عدد محاولات.')
   screen(`<div class="art">${tile(145)}</div><h1>${title}</h1><p>${intro}</p>`+
    (challenge?`<h2>${target} ${movesLabel} · ${count} ${pairs}</h2><p>${t(names[pack])}</p>`:
     `<div class="packs">${names.map((name,i)=>`<button id="pack${i}" aria-pressed="${i===pack}">${tile(packs[i][0])}${t(name)}</button>`).join('')}</div>
     <label>${t('Bord|Board|اللوحة')}<select id="level">${[4,6,8].map(n=>`<option value="${n}" ${n===count?'selected':''}>${n} ${pairs}</option>`).join('')}</select></label>`)+
    button('solo',challenge?'Ga de uitdaging aan|Accept challenge|اقبل التحدي':'Speel solo|Play solo|العب لحالك')+
    (challenge?`<a class="quiet" href="#new/duel">${t('Ander bord|Different board|لوحة ثانية')}</a>`:button('two','Samen op één telefoon|Two on one phone|لاعبين على تلفون واحد','soft')))
   if(!challenge){
     names.forEach((_,i)=>click('#pack'+i,()=>{
       pack=i
       names.forEach((_,j)=>$('#pack'+j).setAttribute('aria-pressed',String(i===j)))
     }))
     $('#level').onchange=e=>{count=+e.target.value}
     click('#two',()=>{duo=true;seed=fresh();play()})
   }
   click('#solo',()=>{duo=false;seed=challenge?.seed??fresh();play()})
 }
 function play(){
   const deck=board(seed,pack,count)
   let first=-1,turns=0,active=0,locked=false
   const score=[0,0],found=new Set()
   const status=()=>duo?
     `${player} 1 · ${score[0]} &nbsp; / &nbsp; ${player} 2 · ${score[1]}<br>${player} ${active+1} ${t('is aan de beurt|to play|دوره')}`:
     `${found.size/2}/${count} ${pairs} · ${turns} ${movesLabel}${target?' · '+t('Doel|Target|الهدف')+' '+target:''}`
   screen(`<h2>${title}</h2><div class="duelScore" aria-live="polite">${status()}</div>
    <div class="duelBoard" id="board">${deck.map((id,i)=>`<button type="button" id="flip${i}" aria-label="${t('Kaart|Card|بطاقة')} ${i+1}"><span class="inner"><span class="back">?</span>${tile(id)}</span></button>`).join('')}</div>`+
    (duo?`<small>${t('Een paar gevonden? Nog een keer!|A match gives you another turn!|إذا لقيت زوج، العب كمان!')}</small>`:'')+button('stop','Terug|Back|رجوع','quiet'))
   click('#stop',menu)
   const area=$('#board'),info=$('.duelScore')
   const cards=deck.map((_,i)=>$('#flip'+i))
   deck.forEach((id,i)=>click('#flip'+i,()=>{
     if(locked||found.has(i)||i===first)return
     cards[i].classList.add('up')
     cards[i].setAttribute('aria-label',t('Foto|Photo|صورة')+' '+(packs[pack].indexOf(id)+1))
     if(first<0){first=i;return}
     turns++
     const a=first,match=deck[a]===id
     first=-1
     locked=true
     if(match){
       for(const n of [a,i]){
         cards[n].classList.add('found')
         cards[n].disabled=true
         found.add(n)
       }
       score[active]++
       notes([523,659,784])
     }else{
       notes([392,330])
       if(duo)active=1-active
     }
     info.innerHTML=status()
     setTimeout(()=>{
       if(!area.isConnected)return
       if(!match)for(const n of [a,i]){
         cards[n].classList.remove('up')
         cards[n].setAttribute('aria-label',t('Kaart|Card|بطاقة')+' '+(n+1))
       }
       locked=false
       if(found.size===deck.length)finish(turns,score)
     },match?380:900)
   }))
 }
 function finish(turns,score){
   const key='duelBest:'+pack+':'+count
   const best=Math.min(Number(localStorage[key])||Infinity,turns)
   if(!duo)localStorage[key]=String(best)
   const tie=t('Gelijkspel!|It’s a tie!|تعادل!')
   const message=duo?(score[0]===score[1]?tie:player+' '+(score[0]>score[1]?1:2)+' '+t('wint!|wins!|فاز!')):
     target?(turns===target?tie:turns<target?t('Je wint!|You win!|فزت!'):t('Volgende keer pak je ze!|You’ll get them next time!|المرة الجاية بتفوز!')):
     t('Alle paren gevonden!|All pairs found!|لقيت كل الأزواج!')
   screen(video('champions')+`<h1>${message}</h1><h2>${duo?score.join(' – '):turns+' '+movesLabel}</h2>`+
    (!duo?`<p>${t('Persoonlijk record|Personal best|أفضل نتيجة')} · ${best} ${movesLabel}</p>`+button('duelShare','Daag een vriend uit|Challenge a friend|تحدّى رفيقك'):'')+
    button('again','Nog een ronde|Play again|جولة كمان','soft')+button('options','Instellingen|Options|خيارات','quiet'))
   if(!duo)click('#duelShare',()=>share(base+'#new/duel/'+[seed,pack,count,turns].join('-'),title+' · '+turns+' '+movesLabel+' · '+t('Kun jij het beter?|Can you beat me?|بتقدر تتفوق علي؟')))
   click('#again',()=>{seed=challenge?.seed??fresh();play()})
   click('#options',menu)
   celebrate();notes([523,659,784,1047])
 }
 menu()
}

