const fs=require('fs');const exists=fs.existsSync;fs.existsSync=p=>String(p).endsWith('xai.paused')?false:exists(p);const http=require('node:http'),assert=require('node:assert/strict')
let handler,calls=[]
http.createServer=fn=>{handler=fn;return{listen(){}}}
global.fetch=async(url,opt)=>{
 const body=JSON.parse(opt.body)
 if(url.endsWith('responses'))return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(require('./episode.json').slice(0,8))}]}]})
 calls.push(body.voice_id)
 return new Response('mock')
}
require('./serve.cjs')
async function test(mode,n){
 calls=[]
 const host='127.0.0.1:8175'
 const req=Object.assign(require('stream').Readable.from([JSON.stringify({token:'test',mode,voices:['helix','cosmo']})]),{headers:{host,origin:'http://'+host,'content-type':'application/json'},method:'POST',url:'/episode'})
 let res={setHeader(){},writeHead(c){assert.equal(c,200);return this},write(){},end(){}}
 await handler(req,res)
 assert.deepEqual(calls,Array.from({length:n},(_,i)=>mode==='guest'||i%2?'cosmo':'helix'))
 console.log(mode,n)
}
;(async()=>{for(const [m,n] of Object.entries({host:1,guest:1,script:22,improv:8,hour:8}))await test(m,n)})()


