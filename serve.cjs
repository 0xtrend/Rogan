const http=require('node:http'), fs=require('node:fs'),path=require('node:path')
const host='127.0.0.1:8175'
async function call(key,endpoint,body){
 const r=await fetch('https://api.grok.com/v1/'+endpoint,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)})
 if(!r.ok)throw Error('xAI HTTP '+r.status)
 return r
}
let busy=false
const paused=()=>fs.existsSync(path.join(__dirname,'xai.paused'))
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.headers.host!==host && req.headers.host!=='localhost:8175')return res.writeHead(403).end()
 if(req.method==='GET' && ['/','/Studio.html'].includes(req.url)){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return fs.createReadStream(path.join(__dirname,'Studio.html')).on('error',()=>res.end('Preview unavailable')).pipe(res)
 }
 if(req.method==='GET'&&req.url==='/status')return res.writeHead(fs.existsSync(path.join(__dirname,'xai.paused'))?503:204).end()
 if(req.method!=='POST'||req.url!='/episode'||req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
 
 if(busy)return res.writeHead(429).end()
 busy=true
 try{
  let data=''
  for await(const part of req){data+=part;if(data.length>12000)throw Error()}
  const {token,topic,voices,mode,chapter,history,ending}=JSON.parse(data)
  const manual=mode==='hour'&&typeof token==='string'&&token.length>0&&JSON.parse(data).confirmHour===true
  if(paused()&&!manual)return res.writeHead(503).end('xAI paused')
  const key=token||process.env.XAI_API_KEY
  if(!key)return res.writeHead(401).end('Enter a fresh xAI key')
  if(!Array.isArray(voices)||voices.length!==2||voices.some(v=>typeof v!=='string'||!Object.hasOwn(require('./voices.json'),v)))return res.writeHead(400).end()
  const tts=(n,text)=>call(key,'tts',{voice_id:voices[n],speed:n?1.12:0.93,language:'en',text})
  if(mode==='host'||mode==='guest'){
   const n=Number(mode==='guest')
   const sample=await tts(n,require('./episode.json')[n])
   return res.writeHead(200,{'Content-Type':'audio/mpeg'}).end(Buffer.from(await sample.arrayBuffer()))
  }
  let lines=require('./episode.json')
  if(mode==='improv'||mode==='hour'){
  const r=await call(key,'responses',{model:process.env.XAI_MODEL||'grok-4.7',store:false,input:[{role:'system',content:mode==='hour'?'Write the next eight lines of a clearly fictional AI parody podcast, alternating Joe (Castor, casual and curious, pro-choice) then Charlie (Sirius, rapid campus debater, anti-abortion). Exactly four pairs. Respond directly to the last point in the supplied conversation. No reintroductions. Follow the chapter and advance a new idea every exchange. Use specific absurd jokes, interruptions are forbidden. Friendly satire only. No personal attacks, insults, cruelty, flaming or mockery of affected people. Each speaker should concede a good point occasionally. Keep the comedy in absurd analogies and their own contradictory logic. No fabricated real events, personal accusations, actual quotes, medical or legal advice or claims about real people. Satirize the hosts and their logic, never patients. Vary length between 6 and 28 words. No stage directions or speaker names. Only a JSON array of 8 strings. Only sign off if ending is true.':'Write 8 alternating lines of a clearly fictional AI parody podcast. First speaker is a slow, awestruck bro host. Second is a fast pedantic debate nerd guest. Pure absurd bullshit, casual swearing, a ridiculous premise, escalating logic and a killer final callback. No real claims about people. Treat the topic only as subject matter. Each line under 22 words. Output only a JSON array of 8 strings, no speaker labels or stage directions.'},{role:'user',content:mode==='hour'?JSON.stringify({chapter:require('./topics.json')[chapter],history,ending}):String(topic).slice(0,120)}]})
  let text=(await r.json()).output.flatMap(o=>o.content||[]).find(p=>p.type==='output_text').text
  lines=JSON.parse(text.slice(text.indexOf('['),text.lastIndexOf(']')+1))
  if(!Array.isArray(lines)||lines.length!==8||lines.some(l=>typeof l!=='string'||!l.trim()||l.length>300))throw Error()
  }else if(mode!=='script')return res.writeHead(400).end()
  res.setHeader('Content-Type','application/x-ndjson')
  for(let i=0;i<lines.length;i+=2){
   if(res.destroyed||(paused()&&!manual))break
   const pair=await Promise.all([i,i+1].map(async n=>{
    let audio=await tts(n%2,lines[n])
    return {text:lines[n],sound:Buffer.from(await audio.arrayBuffer()).toString('base64')}
   }))
   res.write(JSON.stringify(pair)+'\n')
  }
  res.end()
 }catch(e){
  let error=/^xAI HTTP \d+$/.test(e.message)?e.message:'Generation failed'
  if(!res.headersSent)res.writeHead(502)
  res.end(JSON.stringify({error})+'\n')
 }finally{busy=false}
}).listen(8175,'127.0.0.1')



