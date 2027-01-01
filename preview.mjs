import {card} from './server/card.mjs'
// Local demo, no npm dependencies. Bind only to loopback.
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {readFile,stat} from 'node:fs/promises'
import {service} from './server/bears.mjs'
import os from 'node:os'
import path from 'node:path'
const run=service({dir:path.join(os.homedir(),'.bearly-local')})
const files={
 '/moments.mjs':'src/moments.mjs',
 '/bear/daylight.webp':'public/bear/daylight.webp',
 '/bear/letter.jpg':'public/bear/letter.jpg',
 '/cinema.mjs':'src/cinema.mjs',
 ...Object.fromEntries(['cover.webp',...Array.from({length:6},(_,i)=>['film'+(i+1)+'.mp4','film'+(i+1)+'.webp']).flat()].map(n=>['/cinema/'+n,'public/cinema/'+n])),
 '/snow.mjs':'src/snow.mjs','/duel.mjs':'src/duel.mjs','/winter.mjs':'src/winter.mjs','/bear.css':'src/bear.css','/bears.mjs':'src/bears.mjs','/questions.mjs':'src/questions.mjs',
 ...Object.fromEntries([...['together','surprise','champions','goodbye'].flatMap(k=>[k+'.mp4',k+'.webp']),'train.mp4','train.webp','lake.mp4','lake.webp','set9.webp','winter.webp','set8.webp','set3.webp','set4.webp','set5.webp','set6.webp','set7.webp','theme0.mp3','theme1.mp3','theme2.mp3','set0.webp','set1.webp','set2.webp','friends.webp','hug.mp4','dance.mp4','rain.mp4','cake.mp4'].map(n=>['/bear/'+n,'public/bear/'+n]))
}
createServer(async(req,res)=>{
 const send=(type,data,status=200)=>{
 res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'})
 res.end(data)
 }
 try{
 if(req.headers.host!=='127.0.0.1:4173')return send('text/plain','Forbidden',403)
 if(req.url.startsWith('/api/bears/card/')){
   const [lang,id]=req.url.slice(16).split('/')
   try{return send('text/html',await card(run,'http://127.0.0.1:4173',lang,id))}
   catch{return send('text/plain','Missing',404)}
 }
 if(req.url==='/games'||req.url==='/')return send('text/html','<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bear.css"><div id="root"></div><script type="module" src="/bears.mjs"></script>')
 if(req.url==='/api/bears'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
 let bytes=0,body=[]
 for await(const part of req){bytes+=part.length;if(bytes>153600)return send('text/plain','Too large',413);body.push(part)}
 return send('application/json',JSON.stringify(await run(JSON.parse(Buffer.concat(body).toString()))))
 }
 if(!Object.hasOwn(files,req.url))return send('text/plain','Missing',404)
 const file=files[req.url],ext=file.split('.').pop()
 const url=new URL(file,import.meta.url)
 if(ext==='mp4'){
   const {size}=await stat(url)
   const range=req.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
   const start=range?(range[1]?Number(range[1]):Math.max(0,size-Number(range[2]))):0
   const end=range?.[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1
   if(start>end){
     res.writeHead(416,{'Content-Range':'bytes */'+size})
     return res.end()
   }
   if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
   res.writeHead(range?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1})
   if(req.method==='HEAD')return res.end()
   const stream=createReadStream(url,{start,end})
   res.on('close',()=>stream.destroy())
   return stream.on('error',()=>res.destroy()).pipe(res)
 }
 let data=await readFile(url)
 if(file==='src/bears.mjs')data=data.toString().replace("import './bear.css'",'').replace('import.meta.env.VITE_API_BASE_URL',"''")
 send({jpg:'image/jpeg',mjs:'text/javascript',css:'text/css',mp3:'audio/mpeg',mp4:'video/mp4',webp:'image/webp'}[ext],data)
 }catch(e){send('application/json',JSON.stringify({error:e.publicCode||'invalid'}),400)}
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/games'))
