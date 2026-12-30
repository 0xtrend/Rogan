const http=require('node:http'),assert=require('node:assert/strict')
const get=global.fetch
let server
const create=http.createServer
http.createServer=(...args)=>server=create(...args)
Object.assign(process.env,{PORT:'8194',AUTO_LIVE:'true',XAI_API_KEY:'fake',STREAM_ADMIN:'fake'})
global.fetch=async()=>new Response('no',{status:401})
require('./site/server.cjs')
server.on('listening',async()=>{
 const url='http://127.0.0.1:8194'
 const s=await(await get(url+'/state')).json()
 console.log(s.status,s.queue.length,s.issue,(s.queue.at(-1).end-s.start)/1000)
 assert.equal(s.queue.length,10)
 for(const q of s.queue){
  const audio=await(await get(url+'/line/'+q.id)).arrayBuffer()
  assert(audio.byteLength>0&&q.mouth.length>0)
 }
 console.log('All 10 audio files served with mouth data')
 process.exit()
})
