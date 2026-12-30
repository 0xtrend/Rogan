const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const {setTimeout:wait}=require('node:timers/promises')
for(const k of ['XAI_API_KEY','STREAM_ADMIN','XAI_MODEL','AUTO_LIVE']){
 if(process.env[k])process.env[k]=process.env[k].trim().replace(/\\+$/,'').trim()
}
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
 s.phase=endpoint;const result=await fetch('https://api.grok.com/v1/'+endpoint,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+process.env.XAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.any([s.abort.signal,AbortSignal.timeout(endpoint==='tts'?30000:90000)])})
 if(!result.ok)throw Error('Grok HTTP '+result.status)
 return result
}
async function write(s,chapter,previous){
 // grok-4.7 defaults to high reasoning effort, which is too slow for a live show
 const body={model:process.env.XAI_MODEL||'grok-4.7',store:false,...(s.plain?{}:{reasoning:{effort:'low'}}),input:[
 {role:'system',content:`For the very first turn only, when previous is empty, begin with "Welcome to Episode 1" and introduce this as an AI parody. Write eight lines continuing an explicitly fictional AI parody podcast. Joe is a curious, casual pro-choice host. Charlie is an articulate, quick campus debater who opposes abortion. Alternate Joe then Charlie, four pairs. Keep it a thoughtful conversation about the supplied real topic. Show both arguments fairly. Wry conversational comedy about their logic and debate habits only. No flaming, personal attacks, fabricated biographical claims, anecdotes, quotes, medical or legal advice, invented stats, stage directions, surreal premises, or props. Ask concrete questions, address the last point, allow concessions, never repeat a previous line. Move naturally to the new chapter. No reintroduction. Sign off only if ending is true. Return just a JSON array of 8 strings without speaker labels, 10 to 26 words per line.`},
 {role:'user',content:JSON.stringify({chapter:chapters[chapter],previous,ending:false})}]}
 let reply
 try{reply=await api(s,'responses',body)}
 catch(e){
  // a model without configurable reasoning rejects the setting: retry once without it
  if(s.plain||e.message!=='Grok HTTP 400')throw e
  s.plain=true;delete body.reasoning
  reply=await api(s,'responses',body)
 }
 const response=await reply.json()
 let text=response.output.flatMap(o=>o.content||[]).find(c=>c.type==='output_text').text
 let lines=JSON.parse(text.slice(text.indexOf('['),text.lastIndexOf(']')+1))
 if(!Array.isArray(lines)||lines.length<4||lines.some(l=>typeof l!=='string'||!l.trim()||l.length>300))throw Error('Invalid script')
 return lines.slice(0,lines.length&~1)
}
async function voice(s,text,role){
 const r=await api(s,'tts',{voice_id:role?'sirius':'castor',speed:role?1.12:1,language:'en',text,output_format:{codec:'pcm',sample_rate:24000}})
 const data=Buffer.from(await r.arrayBuffer())
 if(data.length<4800||data.length>1800000||data.length%2)throw Error('Invalid audio')
 return data
}
async function produce(s){
 const lines=[]
 let writing=false,fatal=false,writeErrors=0,voiceErrors=0,retryAt=0
 const opening=s.history.length?[]:require('./demo.json')
 for(const [i,text] of opening.entries()){
  const role=i%2
  const wav=fs.readFileSync(path.join(__dirname,'demo','line'+i+'.wav'))
  const rate=wav.readUInt32LE(24)*(role?.96:.73)/24000
  const raw=wav.subarray(wav.indexOf('data')+8)
  const audio=Buffer.alloc(Math.floor(raw.length/2/rate)*2)
  for(let k=0;k<audio.length/2;k++)audio.writeInt16LE(raw.readInt16LE(2*Math.floor(k*rate)),2*k)
  const start=s.cursor||now()+1800,end=start+Math.ceil(audio.length/48)
  s.start??=start
  s.queue.push({id:s.id+'-'+start,start,end,chapter:0,role,text,audio,mouth:envelope(audio),opening:true})
  s.history.push((role?'Charlie: ':'Joe: ')+text)
  s.cursor=end+330
 }
 if(opening.length)s.status='live'
 console.log('Episode 1: opening queued',opening.length)

 function report(e,step){
  const code=e.message?.match(/^Grok HTTP (\d+)$/)?.[1]||(['Invalid audio','Invalid script'].includes(e.message)?e.message:e.name==='TimeoutError'?'timeout':e.name==='SyntaxError'?'invalid JSON':'request failed')
  s.issue=step+' '+code
  console.error('Episode 1:',s.issue)
  if(['400','401','402','403','404'].includes(code))fatal=true
 }
 // Writes the next lines in the background while earlier ones are voiced and played.
 async function script(){
  writing=true
  try{
   const ahead=s.start?Math.max(0,s.cursor-s.start)+lines.length*6500:0
   const chapter=Math.floor(ahead/300000)%chapters.length
   const previous=[...s.history,...lines.map(l=>(l.role?'Charlie: ':'Joe: ')+l.text)].slice(-16)
   const fresh=await write(s,chapter,previous)
   fresh.forEach((text,i)=>lines.push({text,role:i%2,chapter}))
   writeErrors=0;s.issue=null
  }catch(e){
   if(s.abort.signal.aborted)return
   report(e,'responses');retryAt=now()+Math.min(15000,1600*++writeErrors)
  }finally{writing=false}
 }
 while(!s.abort.signal.aborted){
  s.queue=s.queue.filter(q=>q.end>now()-3000)
  if(fatal){
   if(now()<s.cursor){await wait(250);continue}
   stop(s,'unavailable');return
  }
  if(!writing&&lines.length<=8&&now()>=retryAt)script()
  if(!lines.length||s.cursor>now()+60000){await wait(250);continue}
  try{
   const pair=lines.slice(0,2)
   const clips=await Promise.all(pair.map(l=>voice(s,l.text,l.role)))
   if(s.abort.signal.aborted)return
   for(const [i,audio] of clips.entries()){
    const {text,role,chapter}=pair[i]
    const start=Math.max(s.cursor,now()+2400),end=start+Math.ceil(audio.length/48)
    s.start??=start
    if(s.history.length>36)s.history.splice(0,2)
    s.history.push((role?'Charlie: ':'Joe: ')+text)
    s.queue.push({id:s.id+'-'+start,start,end,chapter,role,text,audio,mouth:envelope(audio)})
    s.cursor=end+330
   }
   lines.splice(0,2)
   s.status='live';voiceErrors=0
   if(s.issue?.startsWith('tts'))s.issue=null
  }catch(e){
   if(s.abort.signal.aborted)return
   report(e,'tts')
   await wait(Math.min(15000,1600*++voiceErrors))
  }
 }
}
function begin(){
 show={id:now(),status:'preparing',start:null,cursor:0,queue:[],history:[],abort:new AbortController()}
 const current=show;produce(current).catch(()=>{console.error("Episode 1: opening asset or server failure");stop(current,"unavailable")})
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
 if(url==='/state')return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({now:now(),issue:show?.issue,phase:show?.phase,status:show?.status||'offline',start:show?.start,topics:chapters.map(c=>c[0]),queue:show?.queue.map(({audio,...meta})=>meta)||[]}))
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
setInterval(()=>{if(enabled&&show?.status==='unavailable')takeOver()},60000).unref()


function takeOver(){
 const history=show.history
 show={id:now(),status:'preparing',start:null,cursor:0,queue:[],history,abort:new AbortController()}
 produce(show)
}
