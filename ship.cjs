const fs=require('fs')
let s=fs.readFileSync('site/server.cjs','utf8')
s=s.replace('if(s.start&&current>=s.start+limit){stop(s,\'ended\');break}','').replace('Math.min(11,Math.floor(elapsed/300000))','Math.floor(elapsed/300000)%chapters.length').replace('elapsed>limit-65000','false').replace("if(end>s.start+limit){s.finished=true;break}","if(s.history.length>36)s.history.splice(0,2)").replace("s.id+'-'+s.history.length","s.id+'-'+start").replace('let show=null','let show=null,enabled=process.env.AUTO_LIVE==="true"').replace("if(url==='/stop'){","if(url==='/stop'){enabled=false;").replace("begin();return res.end('Starting the live hour')","enabled=true;begin();return res.end('Starting continuous broadcast')").replace("stop(s,'unavailable');return","stop(s,'unavailable');if(/HTTP 40[13]/.test(e.message))enabled=false;return")
s+="\nif(enabled&&process.env.XAI_API_KEY&&process.env.STREAM_ADMIN)begin()\nsetInterval(()=>{if(enabled&&show?.status==='unavailable')begin()},60000).unref()\n"
fs.writeFileSync('site/server.cjs',s)
const f='site/public/operator.html'
fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace('One shared, 60-minute show.','Continuous show, even without viewers. Set AUTO_LIVE=false to prevent restarts.').replace('Start paid hour','Start 24/7').replace('one paid hour','continuous paid generation'))
const v=fs.readFileSync('view.js','utf8')
fs.writeFileSync('site/client.js',v.slice(0,v.indexOf('function go(')).replace('document.body.prepend(r.domElement)',"const stage=document.getElementById('stage');stage.prepend(r.domElement)").replace(/onresize=.*\n/,'').replace('onresize()',''))
