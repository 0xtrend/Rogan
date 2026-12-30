const fs=require('fs')
let s=fs.readFileSync('site/server.cjs','utf8')
s=s.replace("const chapters=",`for(const k of ['XAI_API_KEY','STREAM_ADMIN','XAI_MODEL','AUTO_LIVE']){
 if(process.env[k])process.env[k]=process.env[k].trim().replace(/\\\\+$/,'').trim()
}
const chapters=`)
s=s.replace('AbortSignal.timeout(35000)',"AbortSignal.timeout(endpoint==='tts'?30000:90000)").replace('const result=await fetch','s.phase=endpoint;const result=await fetch')
s=s.replace("let round=[],errors=0",`let round=[],errors=0
 const opening=require('./demo.json')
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
 s.status='live'
 console.log('Episode 1: opening queued',opening.length)
`)
s=s.replace('if(s.cursor>current+32000||s.finished)',"if(s.cursor>current+32000&&round.length)").replace("if(!round.length)round=await write(s,chapter,false)","if(!round.length){round=await write(s,chapter,false);if(s.cursor>now()+32000)continue}")
s=s.replace("s.status='live';errors=0","s.status='live';s.issue=null;errors=0")
s=s.replace("if(++errors>=3||/HTTP 40[13]/.test(e.message)){stop(s,'unavailable');if(/HTTP 40[13]/.test(e.message))enabled=false;return}",`const code=e.message.match(/^Grok HTTP (\\d+)$/)?.[1]||(['Invalid audio','Invalid script'].includes(e.message)?e.message:e.name==='TimeoutError'?'timeout':e.name==='SyntaxError'?'invalid JSON':'request failed')
   s.issue=s.phase+' '+code
   console.error('Episode 1:',s.issue)
   if(++errors>=3||['400','401','402','403','404'].includes(code)){
    if(['400','401','402','403','404'].includes(code))enabled=false
    while(!s.abort.signal.aborted&&now()<s.cursor)await wait(250)
    if(!s.abort.signal.aborted)stop(s,'unavailable')
    return
   }`)
s=s.replace(' produce(show)',' const current=show;produce(current).catch(()=>{console.error("Episode 1: opening asset or server failure");stop(current,"unavailable")})')
s=s.replace('now:now(),status:','now:now(),issue:show?.issue,phase:show?.phase,status:')
s=s.replace('if(enabled&&show?.status===\'unavailable\')begin()', "if(enabled&&show?.status==='unavailable')takeOver()")
s+=`
function takeOver(){
 const history=show.history
 show={id:now(),status:'preparing',start:null,cursor:0,queue:[],history,abort:new AbortController()}
 produce(show)
}
`
s=s.replace('const opening=require','const opening=s.history.length?[]:require').replace("s.status='live'\n console.log","if(opening.length)s.status='live'\n console.log")
fs.writeFileSync('site/server.cjs',s)
let c=fs.readFileSync('site/client.js','utf8').replace("const title=state.status==='live'","const title=q?.opening?'RECORDED INTRO':state.status==='live'&&!state.queue.some(x=>x.end>t)?'BUFFERING':state.status==='live'")
fs.writeFileSync('site/client.js',c)
require('esbuild').buildSync({entryPoints:['site/client.js'],bundle:true,minify:true,outfile:'site/public/studio.js'})
