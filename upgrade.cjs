const fs=require('fs')
function edit(file,fn){fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8').replaceAll('\r','')))}
edit('serve.cjs',s=>s.replace('{token,topic}',"{token,topic,voices,mode}").replace("  const r=await call(key,'responses'",`  if(!Array.isArray(voices)||voices.length!==2||voices.some(v=>typeof v!=='string'||!Object.hasOwn(require('./voices.json'),v)))return res.writeHead(400).end()
  const tts=(n,text)=>call(key,'tts',{voice_id:voices[n],speed:n?1.12:0.93,language:'en',text})
  if(mode==='host'||mode==='guest'){
   const n=Number(mode==='guest')
   const sample=await tts(n,require('./episode.json')[n])
   return res.writeHead(200,{'Content-Type':'audio/mpeg'}).end(Buffer.from(await sample.arrayBuffer()))
  }
  let lines=require('./episode.json')
  if(mode==='improv'){
  const r=await call(key,'responses'`).replace('let lines=JSON','lines=JSON').replace("  res.setHeader('Content-Type','application/x-ndjson')","  }else if(mode!=='script')return res.writeHead(400).end()\n  res.setHeader('Content-Type','application/x-ndjson')").replace('i<8','i<lines.length').replace("call(key,'tts',{voice_id:n%2?'rex':'atlas',language:'en',text:lines[n]})","tts(n%2,lines[n])"))
edit('panel.html',s=>s.replace('<button id="start">▶ Play episode</button><button id="fresh">Improvise with xAI</button>','<button id="fresh">▶ Grok voices</button><button id="start">Offline demo</button>').replace('#start,#generate','#fresh,#script').replace('</style>',`
dialog{width:420px;max-width:84vw;background:#181619;max-height:85vh}
dialog h2{margin:6px 0 18px;font-size:23px}
dialog p{color:#c8bec0;line-height:1.45}
select{background:#29262a;color:white;padding:10px;border:1px solid #ffffff24;border-radius:8px;min-width:0;flex:1}
.cast{display:flex;margin:6px 0 16px;gap:6px}
.cast button{background:#412823;color:#ffbb98}
#cancel{float:right}#notice{color:#ffbd93;margin:6px 0}
</style>`).replace('LIVE IMPROV · AI PARODY</b><h2>Give them a topic</h2>',`GROK · AI PARODY</b><button id="cancel">Close</button><h2>Cast the episode</h2>
<label for="host">Joe · Host</label><div class="cast"><select id="host"></select><button id="tryHost">▶ Test Joe</button></div>
<label for="guest">Charlie · Guest</label><div class="cast"><select id="guest"></select><button id="tryGuest">▶ Test Charlie</button></div>
<label for="topic">Improv topic</label>`).replace(/<p>One round[^]*$/, `<p>Tests use one spoken line. Episode 1 reads the 14-line script. Improv writes and voices 8 new lines. Each uses xAI credits. The key stays in memory until you close this panel or start playback.</p>
<div id="notice" role="status"></div><button id="script">▶ Episode 1</button><button id="generate">Improvise</button></dialog>`))
edit('view.js',s=>s.replace('async function run(live){','async function run(live){').replace("live?'xAI · WRITING'","live?'GROK · PREPARING AUDIO'").replace("live?'xAI IMPROV'", "live==='improv'?'GROK IMPROV':live?'GROK SCRIPT'").replace('live?(guest?1.14:.91)','live?1').replace('eq.gain.value=guest?4:5','eq.gain.value=live?0:guest?4:5').replace('JSON.stringify({token,topic:', 'JSON.stringify({token,voices:cast(),mode:live,topic:').replace('key in Improvise','key in Grok voices').split("$('cancel').onclick")[0])
