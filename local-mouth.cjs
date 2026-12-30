const fs=require('fs')
process.env.PORT='8183';process.env.AUTO_LIVE='true';process.env.XAI_API_KEY='local';process.env.STREAM_ADMIN='local'
let lines=require('./site/demo.json')
global.fetch=async (url,{body})=>{
 let p=JSON.parse(body)
 if(url.endsWith('responses'))return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(lines.slice(0,8))}]}]})
 let data=fs.readFileSync('site/demo/line'+lines.indexOf(p.text)+'.wav')
 return new Response(data.subarray(data.indexOf('data')+8))
}
require('./site/server.cjs')
setTimeout(()=>process.exit(),140000)
