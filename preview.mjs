// Local demo, no npm dependencies. Bind only to loopback.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {service} from './server/bears.mjs'
import os from 'node:os'
import path from 'node:path'
const run=service({dir:path.join(os.homedir(),'.bearly-local')})
const files={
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
 if(req.url==='/games'||req.url==='/')return send('text/html','<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/bear.css"><div id="root"></div><script type="module" src="/bears.mjs"></script>')
 if(req.url==='/api/bears'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
 let bytes=0,body=[]
 for await(const part of req){bytes+=part.length;if(bytes>153600)return send('text/plain','Too large',413);body.push(part)}
 return send('application/json',JSON.stringify(await run(JSON.parse(Buffer.concat(body).toString()))))
 }
 if(!Object.hasOwn(files,req.url))return send('text/plain','Missing',404)
 const file=files[req.url],ext=file.split('.').pop()
 let data=await readFile(new URL(file,import.meta.url))
 if(file==='src/bears.mjs')data=data.toString().replace("import './bear.css'",'').replace('import.meta.env.VITE_API_BASE_URL',"''")
 send({mjs:'text/javascript',css:'text/css',mp3:'audio/mpeg',mp4:'video/mp4',webp:'image/webp'}[ext],data)
 }catch(e){send('application/json',JSON.stringify({error:e.publicCode||'invalid'}),400)}
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/games'))
