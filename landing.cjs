const fs=require('fs')
let b=fs.readFileSync('build.cjs','utf8')
b=b.replace('fs.writeFileSync',`const uri=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64')
const home=fs.readFileSync('home.html','utf8').replace('HEROURL',uri('hero.png')).replace('GUESTURL',uri('Guest.png'))
const bonus=fs.readFileSync('Fridge.html','utf8').split('id="demo">')[1].split('</script>')[0]
fs.writeFileSync`).replace('<title>Studio • Parody','<meta name="viewport" content="width=device-width, initial-scale=1"><title>JRE Parody • The Sauna Debate').replace('<nav>', '${home}<script type="application/json" id="bonus">${bonus}</script><nav>')
fs.writeFileSync('build.cjs',b)
let s=fs.readFileSync('view.js','utf8')
s=s.replace('let play=true,ctx','let play=true,ctx,air=false,repeat=false,episode=0,ready=false').replace('s.add(g.scene)','s.add(g.scene);ready=true').replace('if(play)m.update','if(!document.getElementById("home").hidden)return;if(play)m.update').replace('function go(i){','function go(i){').replace('c.fov=f;', 'c.fov=air?Math.min(75,Math.max(f,f*1.35/c.aspect)):f;').replace("const ctrl=new AbortController();session=ctrl","if(session)return;const ctrl=new AbortController();session=ctrl").replace("await ctx.resume()\n $('show')","await ctx.resume()\n if(session!==ctrl)return\n $('show')").replace('go(i%8===6?3:guest)',"go(air?(i%9===6?2:guest):i%8===6?3:guest)").replace("source.start(ctx.currentTime+.12)","source.start(ctx.currentTime+.26)").replace("}else for(let line of JSON.parse($('demo').textContent))await speak(line)",`}else do{
  if(air)$('badge').querySelector('b').textContent='AI PARODY  /  '+(episode?'THE FRIDGE INCIDENT':'THE SAUNA DEBATE')
  i=0
  while(!ready&&session===ctrl)await new Promise(ok=>setTimeout(ok,100))
  for(let line of JSON.parse($(episode?'bonus':'demo').textContent)){
    if(session!==ctrl)return
    await speak(line)
  }
  if(session!==ctrl)return
  if(repeat){
   episode=1-episode
   go(2);$('who').textContent='UP NEXT  /  FICTIONAL PARODY';$('words').textContent=episode?'The Fridge Incident':'The Sauna Debate'
   await new Promise(ok=>setTimeout(ok,3200))
  }
 }while(repeat&&session===ctrl)
 if(air&&session===ctrl){leave();return}`)
fs.writeFileSync('view.js',s)
