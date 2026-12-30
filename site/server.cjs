const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const {setTimeout:wait}=require('node:timers/promises')
const chapters=require('./topics.json')
const files={'/banner.png':'banner.png','/':'index.html','/studio.js':'studio.js','/hero.png':'hero.png','/Studio.glb':'Studio.glb','/operator':'operator.html'}
const types={html:'text/html; charset=utf-8',js:'application/javascript',png:'image/png',glb:'model/gltf-binary'}
let show=null,enabled=process.env.AUTO_LIVE==="true"
const now=Date.now
const envelope=require('./envelope.cjs')
function stop(s,status){
 s.abort.abort();s.status=status;s.queue=[]
}
async function api(s,endpoint,payload){
 const result=await fetch('https://api.grok.com/v1/'+endpoint,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+process.env.XAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.any([s.abort.signal,AbortSignal.timeout(35000)])})
 if(!result.ok)throw Error('Grok HTTP '+result.status)
 return result
}
async function write(s,chapter,ending){
 const body={model:process.env.XAI_MODEL||'grok-4.7',store:false,input:[
 {role:'system',content:`For the very first turn only, when previous is empty, begin with "Welcome to Episode 1" and introduce this as an AI parody. Write eight lines continuing an explicitly fictional AI parody podcast. Joe is a curious, casual pro-choice host. Charlie is an articulate, quick campus debater who opposes abortion. Alternate Joe then Charlie, four pairs. Keep it a thoughtful conversation about the supplied real topic. Show both arguments fairly. Wry conversational comedy about their logic and debate habits only. No flaming, personal attacks, fabricated biographical claims, anecdotes, quotes, medical or legal advice, invented stats, stage directions, surreal premises, or props. Ask concrete questions, address the last point, allow concessions, never repeat a previous line. Move naturally to the new chapter. No reintroduction. Sign off only if ending is true. Return just a JSON array of 8 strings without speaker labels, 10 to 26 words per line.`},
 {role:'user',content:JSON.stringify({chapter:chapters[chapter],previous:s.history.slice(-16),ending})}]}
 const response=await (await api(s,'responses',body)).json()
 let text=response.output.flatMap(o=>o.content||[]).find(c=>c.type==='output_text').text
 let lines=JSON.parse(text.slice(text.indexOf('['),text.lastIndexOf(']')+1))
 if(!Array.isArray(lines)||lines.length!==8||lines.some(l=>typeof l!=='string'||!l.trim()||l.length>300))throw Error('Invalid script')
 return lines
}
async function voice(s,text,role){
 const r=await api(s,'tts',{voice_id:role?'sirius':'castor',speed:role?1.12:1,language:'en',text,output_format:{codec:'pcm',sample_rate:24000}})
 const data=Buffer.from(await r.arrayBuffer())
 if(data.length<4800||data.length>1800000||data.length%2)throw Error('Invalid audio')
 return data
}
async function produce(s){
 let round=[],errors=0
 while(!s.abort.signal.aborted){
  const current=now()
  
  s.queue=s.queue.filter(q=>q.end>current-3000)
  if(s.cursor>current+32000||s.finished){await wait(400);continue}
  try{
   const elapsed=s.start?Math.max(0,s.cursor-s.start):0
   const chapter=Math.floor(elapsed/300000)%chapters.length
   if(!round.length)round=await write(s,chapter,false)
   const pair=await Promise.all(round.slice(0,2).map((text,i)=>voice(s,text,i)))
   if(s.abort.signal.aborted)break
   for(const [role,audio] of pair.entries()){
    const start=Math.max(s.cursor,now()+2400)
    s.start??=start
    const end=start+Math.ceil(audio.length/48)
    if(s.history.length>36)s.history.splice(0,2)
    const text=round.shift()
    s.history.push((role?'Charlie: ':'Joe: ')+text)
    s.queue.push({id:s.id+'-'+start,start,end,chapter,role,text,audio,mouth:envelope(audio)})
    s.cursor=end+330
   }
   s.status='live';errors=0
  }catch(e){
   if(s.abort.signal.aborted)return
   if(++errors>=3||/HTTP 40[13]/.test(e.message)){stop(s,'unavailable');if(/HTTP 40[13]/.test(e.message))enabled=false;return}
   await wait(1600*errors)
  }
 }
}
function begin(){
 show={id:now(),status:'preparing',start:null,cursor:0,queue:[],history:[],abort:new AbortController()}
 produce(show)
}
http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 const url=req.url.split('?')[0]
 if(req.method==='POST'&&['/start','/stop'].includes(url)){
  if(!process.env.STREAM_ADMIN||req.headers.authorization!=='Bearer '+process.env.STREAM_ADMIN)return res.writeHead(403).end()
  if(url==='/stop'){enabled=false;if(show)stop(show,'offline');return res.end('Stopped')}
  if(!process.env.XAI_API_KEY)return res.writeHead(503).end('Set XAI_API_KEY on the server first.')
  if(show&&!show.abort.signal.aborted)return res.writeHead(409).end('Already running')
  enabled=true;begin();return res.end('Starting continuous broadcast')
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return res.writeHead(405).end()
 if(url==='/health')return res.end('ok')
 if(url==='/state')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({now:now(),status:show?.status||'offline',start:show?.start,topics:chapters.map(c=>c[0]),queue:show?.queue.map(({audio,...meta})=>meta)||[]}))
 if(url.startsWith('/line/')){
  const q=show?.queue.find(x=>x.id===url.slice(6))
  if(q)return res.writeHead(200,{'Content-Type':'application/octet-stream'}).end(q.audio)
 }
 if(!Object.hasOwn(files,url))return res.writeHead(404).end()
 const f=files[url]
 if(f.endsWith('.glb')||f.endsWith('.png'))res.setHeader('Cache-Control','public,max-age=3600')
 res.setHeader('Content-Type',types[f.split('.').pop()])
 fs.createReadStream(path.join(__dirname,'public',f)).on('error',()=>res.end()).pipe(res)
}).listen(Number(process.env.PORT||8175),process.env.RENDER?'0.0.0.0':'127.0.0.1')

if(enabled&&process.env.XAI_API_KEY&&process.env.STREAM_ADMIN)begin()
setInterval(()=>{if(enabled&&show?.status==='unavailable')begin()},60000).unref()

