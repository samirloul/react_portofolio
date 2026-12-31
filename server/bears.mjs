import {randomBytes,createHash} from 'node:crypto'
import {mkdir,readFile,rename,writeFile,unlink} from 'node:fs/promises'
import path from 'node:path'

const token=()=>randomBytes(20).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const fail=(code='invalid')=>{throw Object.assign(new Error(code),{publicCode:code})}
const check=(condition,code)=>{if(!condition)fail(code)}
const str=(v,n,required=false)=>{
  check(typeof v==='string' && v.length<=n && (!required||v.trim()))
  return v.trim()
}
const kinds=['hug','quiz','day','winter','match','flags','birthday','stars','letter','vote','pet']
const day=86400000
function answers(g,a){
  check(Array.isArray(a)&&a.length===g.size)
  const max={quiz:4,day:4,winter:4,match:2,flags:3,vote:g.names.length}[g.kind]
  check(a.every(v=>Number.isInteger(v)&&v>=0&&v<max))
  return a
}
// Store a YouTube video ID only. No third-party requests before the visitor opens it.
function youtube(raw){
  if(!raw)return ''
  let url
  try{url=new URL(str(raw,600,true))}catch{fail('youtube')}
  check(url.protocol==='https:'&&!url.username&&!url.password&&!url.port,'youtube')
  const host=url.hostname.replace(/^www\./,'')
  let id
  if(host==='youtu.be')id=url.pathname.slice(1)
  if(['youtube.com','m.youtube.com','music.youtube.com'].includes(host)){
    id=url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)\/?$/)?.[1]
  }
  check(typeof id==='string'&&/^[\w-]{11}$/.test(id),'youtube')
  return id
}
function media(v){
  if(!v)return ''
  check(typeof v==='string'&&v.length<135000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(v))
  return v
}
function build(b,now){
  const kind=b.kind
  check(kinds.includes(kind))
  const size=['quiz','day','winter','match','flags','vote'].includes(kind)?b.size:0
  check(size===0?!['quiz','day','winter','match','flags','vote'].includes(kind):[5,10,20].includes(size))
  if(kind==='winter'||kind==='day')check(size===5)
  if(kind==='day')check(b.order===undefined||Array.isArray(b.order)&&b.order.every((v,i)=>v===i))
  const unlock=['birthday','stars','letter'].includes(kind)?b.unlock||0:0
  if(unlock||kind==='birthday'||kind==='letter')check(Number.isSafeInteger(unlock)&&unlock>now&&unlock<=now+day*731,'time')
  const names=kind==='vote'&&Array.isArray(b.names)?b.names.map(n=>str(n,24,true)):[]
  if(kind==='vote')check(names.length>=2&&names.length<=10&&new Set(names).size===names.length)
  const g={id:token(),treat:youtube(b.youtube),kind,size,unlock,names,name:str(b.name,30,true),rows:[],closed:false,created:now}
  if(kind==='hug'){
    check(!b.picks)
    g.to=str(b.to,30,true)
    g.letter=str(b.letter,600,true)
  }
  if(kind==='letter')g.letter=str(b.letter,800,true)
  if(size){
    if(b.order!==undefined){
      check(Array.isArray(b.order)&&b.order.length===size&&new Set(b.order).size===size)
      check(b.order.every(i=>Number.isInteger(i)&&i>=0&&i<(kind==='winter'?5:20)))
      g.order=b.order
    }
    if(kind==='vote'){
      if(b.answers?.length)g.rows.push({name:g.name,id:token(),at:now,answers:answers(g,b.answers),message:'',gift:'',photo:''})
    }else g.key=answers(g,b.answers)
  }else if(b.picks){
    const limits={birthday:[4,4,3],stars:[3,3],pet:[3,3],letter:[3,3,3]}[kind]
    check(Array.isArray(b.picks)&&b.picks.length===limits.length)
    check(b.picks.every((v,i)=>Number.isInteger(v)&&v>=0&&v<limits[i]))
    if(kind!=='letter')g.picks=b.picks
  }
  return g
}
function view(g,owner,now){
  const {id,kind,size,unlock,names,name,closed,custom,options}=g
  const locked=unlock>now
  const data={id,kind,size,unlock,names,name,closed,custom,options,order:g.order,picks:g.picks,locked,count:g.rows.length,now}
  if(kind==='hug'&&(owner||!closed))Object.assign(data,{to:g.to,letter:g.letter})
  if(kind==='letter'&&!locked)data.letter=g.letter
  if(kind==='pet'){
    data.days=new Set(g.rows.map(r=>Math.floor(r.at/day))).size
    data.food=g.rows.length
  }
  if(owner&&!locked)Object.assign(data,{rows:g.rows,key:g.key,treat:g.treat})
  return data
}
function update(g,b,now){
  const owner=typeof b.secret==='string'&&digest(b.secret)===g.hash
  if(b.action==='play')return view(g,false,now)
  if(b.action==='send'){
    check(!g.closed,'closed')
    check(g.rows.length<100,'full')
    check(g.kind!=='letter'||now>=g.unlock,'locked')
    const r={id:token(),at:now,name:str(b.name,30,true),message:str(b.message||'',600,['birthday','stars','pet'].includes(g.kind)),track:youtube(b.youtube),photo:media(b.photo),gift:str(b.gift||'',12),answers:answers(g,b.answers)}
    if(g.kind==='pet'){
      const player=digest(str(b.player,60,true))
      check(!g.rows.some(x=>x.player===player&&Math.floor(x.at/day)===Math.floor(now/day)),'today')
      r.player=player
    }
    if(g.key)r.score=r.answers.filter((v,i)=>v===g.key[i]).length
    if(g.kind==='day'){
      let turn=0
      r.plan=r.answers.map((v,i)=>v===g.key[i]||turn++%2===0?v:g.key[i])
    }
    g.rows.push(r)
    return {plan:r.plan,score:r.score,count:g.rows.length,treat:g.treat||'',same:g.kind==='match'?g.key.findIndex((v,i)=>v===r.answers[i]):undefined}
  }
  check(owner,'denied')
  if(b.action==='delete')return null
  if(b.action==='toggle')g.closed=!g.closed
  if(b.action==='remove')g.rows=g.rows.filter(r=>r.id!==b.row)
  check(['manage','remove','toggle'].includes(b.action))
  return view(g,true,now)
}

// Lock each game during changes. Files are intended for one local process or a mounted disk.
export function service({db,dir,clock=Date.now}){
  let ready,queue=Promise.resolve()
  async function run(b){
    check(b&&typeof b==='object')
    const creating=b.action==='create'
    const fresh=creating?build(b,clock()):null
    const id=fresh?.id||b.id
    check(typeof id==='string'&&/^[a-f0-9]{40}$/.test(id))
    const secret=creating?token():null
    if(fresh)fresh.hash=digest(secret)
    const write=!['play','manage'].includes(b.action)
    if(db){
      ready??=db.query('CREATE TABLE IF NOT EXISTS bear_games (id text PRIMARY KEY, data jsonb NOT NULL)').catch(e=>{ready=null;throw e})
      await ready
      const client=await db.connect()
      try{
        await client.query('BEGIN')
        const game=fresh||(await client.query('SELECT data FROM bear_games WHERE id=$1 FOR UPDATE',[id])).rows[0]?.data
        check(game,'missing')
        const result=creating?{id,secret}:update(game,b,clock())
        if(creating)await client.query('INSERT INTO bear_games VALUES ($1,$2)',[id,game])
        else if(!result)await client.query('DELETE FROM bear_games WHERE id=$1',[id])
        else if(write)await client.query('UPDATE bear_games SET data=$2 WHERE id=$1',[id,game])
        await client.query('COMMIT')
        return result||{deleted:true}
      }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
    }
    check(dir,'storage')
    await mkdir(dir,{recursive:true})
    const file=path.join(dir,id+'.json')
    const game=fresh||JSON.parse(await readFile(file,'utf8').catch(e=>{if(e.code==='ENOENT')fail('missing');throw e}))
    const result=creating?{id,secret}:update(game,b,clock())
    if(!result)await unlink(file)
    else if(write){
      await writeFile(file+'.tmp',JSON.stringify(game),{mode:0o600})
      await rename(file+'.tmp',file)
    }
    return result||{deleted:true}
  }
  return b=>{
    if(db)return run(b)
    const next=queue.then(()=>run(b))
    queue=next.catch(()=>{})
    return next
  }
}
