import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const r=new T.WebGLRenderer({antialias:true}),s=new T.Scene,c=new T.PerspectiveCamera(36,1,.015,35),ctrl=new OrbitControls(c,r.domElement)
document.body.prepend(r.domElement)
r.toneMapping=T.ACESFilmicToneMapping
r.setPixelRatio(Math.min(2,devicePixelRatio))
onresize=()=>{r.setSize(innerWidth,innerHeight);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}
onresize()
s.add(new T.HemisphereLight(0xffe7d9,0x897075,1.05))
for(let [x,y,z,p,h] of [[-.8,2.1,1.4,6,0xffdbbb],[1.5,2,1.8,5,0xe0ecff],[-1,1.9,-1,3,0xff8945],[1,1,1,.4,0xff5522]]){
let l=new T.PointLight(h,p,5);l.position.set(x,y,z);s.add(l)}
let views=[[-.43,1.44,1.81,0,1.14,0,36],[.43,1.44,.15,0,1.15,1.96,34],[2.78,1.94,3.54,-.36,1.03,.79,48],[2.71,1.4,.93,0,1,.95,39],[-2.85,2.21,-1.47,0,1,1,51]]
function go(i){let [x,y,z,a,b,d,f]=views[i];c.position.set(x,y,z);ctrl.target.set(a,b,d);c.fov=air?Math.min(75,Math.max(f,f*1.35/c.aspect)):f;c.updateProjectionMatrix();ctrl.update()}
go(2)
let play=true,ctx,air=false,repeat=false,episode=0,ready=false
document.querySelectorAll('nav button').forEach((el,i)=>el.onclick=()=>i<5?go(i):toggle(el))
new GLTFLoader().parse(Uint8Array.from(atob(document.getElementById('data').textContent),x=>x.charCodeAt(0)).buffer,'',g=>{
s.add(g.scene);ready=true
let m=new T.AnimationMixer(g.scene);if(g.animations.length)g.animations.forEach(clip=>m.clipAction(clip).play())
let last=performance.now()
r.setAnimationLoop(now=>{if(!document.getElementById("home").hidden)return;if(play)m.update(Math.min(.05,(now-last)/1000));last=now;r.render(s,c)})
},console.error)

const $=id=>document.getElementById(id)
let session,source
function toggle(el){
 play=!play;el.textContent=play?'Pause':'Play'
 if(ctx)play?ctx.resume():ctx.suspend()
}
function finish(msg=''){
 session?.abort();session=null;source?.stop();source=null
 $('show').hidden=false;$('sub').hidden=true;$('msg').textContent=msg
}
async function run(live){
 if(session)return;const ctrl=new AbortController();session=ctrl
 try{
 ctx??=new AudioContext()
 if(!play)toggle(document.querySelector('nav button:last-child'))
 await ctx.resume()
 if(session!==ctrl)return
 $('show').hidden=true;$('sub').hidden=false
 $('who').textContent=live?'GROK · PREPARING AUDIO':'EPISODE 01'
 $('words').textContent=live?'Preparing the first exchange…':'The Sauna Debate'
 let i=0
 async function speak({text,sound}){
  let clip=await ctx.decodeAudioData(Uint8Array.from(atob(sound),c=>c.charCodeAt(0)).buffer)
  if(session!==ctrl)throw Error()
  const guest=i%2
  go(air?(i%9===6?2:guest):i%8===6?3:guest)
  $('who').textContent=(guest?'CHARLIE KIRK':'JOE ROGAN')+'  /  '+(live==='improv'?'GROK IMPROV':live?'FICTIONAL DEBATE':'SCRIPTED PARODY')
  $('words').textContent=text
  source=ctx.createBufferSource();source.buffer=clip
  source.playbackRate.value=live?(guest?1:1.08):(guest?.96:.73)
  let eq=ctx.createBiquadFilter();eq.type='peaking';eq.frequency.value=guest?1650:175;eq.gain.value=live?0:guest?4:5
  source.connect(eq).connect(ctx.destination)
  await new Promise(resolve=>{source.onended=resolve;source.start(ctx.currentTime+.26)})
  i++
 }
 if(live){
  let token=$('token').value.trim();$('token').value=''
  let r=await fetch('/episode',{method:'POST',signal:ctrl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({token,voices:cast(),mode:live,topic:$('topic').value})})
  if(!r.ok)throw Error(r.status===503?'xAI is paused.':r.status===401?'Enter a fresh xAI key in Grok voices.':r.status===502?(await r.json()).error:'Use the localhost viewer for live mode.')
  let buf=''
  for await(let chunk of r.body.pipeThrough(new TextDecoderStream())){
   buf+=chunk
   while(buf.includes('\n')){
    let split=buf.indexOf('\n'),pair=JSON.parse(buf.slice(0,split));buf=buf.slice(split+1)
    if(pair.error)throw Error(pair.error)
    for(let line of pair)await speak(line)
   }
  }
 }else do{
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
 if(air&&session===ctrl){leave();return}
 if(session===ctrl){go(2);finish('End of round')}
 }catch(e){if(session===ctrl)finish(e.message||'Audio unavailable')}
}
$('stop').onclick=()=>finish()
$('start').onclick=()=>run(false)
$('fresh').onclick=()=>$('config').showModal()
const catalog=require('./voices.json')
const cast=()=>[$('host').value,$('guest').value]
let sample,request,previewAudio
function silence(){
 request?.abort();sample?.stop();sample=null;previewAudio?.pause();previewAudio=null;$('playing').textContent=''
 $('notice').textContent=''
}
for(const [role,id,defaultId] of [['host','tryHost','castor'],['guest','tryGuest','sirius']]){
 for(const [name,tone] of Object.entries(catalog)){
  $(role).add(new Option(name[0].toUpperCase()+name.slice(1)+' · '+tone,name))
 }
 $(role).value=defaultId
 try{let saved=localStorage.getItem('cast-'+role);if(Object.hasOwn(catalog,saved))$(role).value=saved}catch{}
 $(role).onchange=()=>{silence();try{localStorage.setItem('cast-'+role,$(role).value)}catch{}}
 $(id).onclick=async()=>{
  silence()
  const controller=request=new AbortController()
  $('notice').textContent='Loading sample…'
  try{
   ctx??=new AudioContext();await ctx.resume()
   const r=await fetch('/episode',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:role,voices:cast(),token:$('token').value.trim()})})
   if(!r.ok)throw Error(r.status===503?'xAI is paused.':r.status===401?'Enter your replacement xAI key.':r.status===429?'Another request is running. Try again shortly.':r.status===502?(await r.json()).error:'Open the localhost viewer to test voices.')
   const audio=await ctx.decodeAudioData(await r.arrayBuffer())
   if(controller.signal.aborted)return
   sample=ctx.createBufferSource();sample.buffer=audio;sample.playbackRate.value=role==='host'?1.08:1;sample.connect(ctx.destination)
   $('notice').textContent='Playing '+$(role).value
   sample.onended=()=>{if(!controller.signal.aborted)$('notice').textContent=''}
   sample.start()
  }catch(e){if(!controller.signal.aborted)$('notice').textContent=e.message}
 }
}
$('cancel').onclick=()=>{silence();$('token').value='';$('config').close()}
$('config').oncancel=()=>{silence();$('token').value=''}
for(const [id,mode] of [['script','script'],['generate','improv']]){
 $(id).onclick=()=>{silence();$('config').close();run(mode)}
}
async function compare(names,paid=false){
 silence()
 const ctl=request=new AbortController()
 const label=$('playing')
 try{
  for(const name of names){
   if(ctl.signal.aborted)return
   const title=name==='helix'?'Helix':'Castor'
   label.textContent='Loading '+title+'…'
   if(!paid){
    const player=previewAudio=new Audio('https://docs.grok.com/assets/audio/voice_'+name+'.mp3')
    player.onplaying=()=>{if(!ctl.signal.aborted)label.textContent='Playing '+title+' · official sample'}
    await new Promise((ok,fail)=>{
     ctl.signal.addEventListener('abort',ok,{once:true})
     player.onended=ok
     player.play().catch(()=>fail(Error('Could not load the Grok sample.')))
     player.onerror=()=>fail(Error('Could not load the Grok sample.'))
    })
   }else{
    ctx??=new AudioContext();await ctx.resume()
    const r=await fetch('/episode',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'host',voices:[name,$('guest').value],token:$('token').value.trim()})})
    if(!r.ok)throw Error(r.status===503?'xAI is paused.':r.status===401?'Enter a fresh xAI key below.':'Voice test failed · '+r.status)
    const clip=await ctx.decodeAudioData(await r.arrayBuffer())
    if(ctl.signal.aborted)return
    sample=ctx.createBufferSource();sample.buffer=clip;sample.playbackRate.value=1.08;sample.connect(ctx.destination)
    label.textContent='Playing '+title+' · episode script'
    await new Promise(ok=>{sample.onended=ok;sample.start()})
   }
  }
  if(!ctl.signal.aborted)label.textContent='Choose your favorite in Joe’s dropdown above.'
 }catch(e){if(!ctl.signal.aborted)label.textContent=e.message}
}
for(const name of ['helix','castor'])$(name).onclick=()=>compare([name])
$('both').onclick=()=>compare(['helix','castor'])
$('compare').onclick=()=>compare(['helix','castor'],true)



let hideTimer
function reveal(){
 document.body.classList.remove('hide');clearTimeout(hideTimer)
 if(air&&play)hideTimer=setTimeout(()=>document.body.classList.add('hide'),2400)
}
function leave(){
 repeat=false;air=false;episode=0;finish();silence()
 if(!play)toggle(document.querySelector('nav button:last-child'))
 document.body.classList.remove('air','hide');clearTimeout(hideTimer)
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 $('home').hidden=false;ctrl.enabled=true;$('hold').textContent='Pause'
 $('badge').querySelector('b').textContent='AI PARODY / EPISODE 01'
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 else document.documentElement.requestFullscreen?.().catch(()=>{})
}
function watch(loop){
 if(session)return
 air=true;repeat=loop;episode=0;ctrl.enabled=false
 $('home').hidden=true;document.body.classList.add('air');go(2)
 if(loop&&!document.fullscreenElement)fullscreen()
 reveal();run(false)
}
$('watch').onclick=()=>watch(false)
$('stream').onclick=()=>watch(true)
$('explore').onclick=()=>{$('home').hidden=true;go(2)}
$('backHome').onclick=$('homeBtn').onclick=leave
$('full').onclick=fullscreen
document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen'}
$('hold').onclick=()=>{toggle(document.querySelector('nav button:last-child'));$('hold').textContent=play?'Pause':'Resume';reveal()}
addEventListener('pointermove',()=>{if(air)reveal()})
addEventListener('pointerdown',()=>{if(air)reveal()})
addEventListener('keydown',e=>{
 if(!air||e.repeat)return
 if(e.code==='Space'){e.preventDefault();$('hold').click()}
 if(e.code==='KeyF')fullscreen()
 if(e.code==='Escape'&&!document.fullscreenElement)leave()
})
if(location.pathname==='/Studio.html'&&location.protocol!=='file:')$('explore').click()
if(location.protocol==='http:')$('fresh').hidden=true

const chapters=require('./topics.json')
$('chapters').innerHTML=chapters.map(([name],i)=>'<li>'+String(i*5).padStart(2,'0')+':00 · '+name+'</li>').join('')
$('stream').title='One-hour live show'
$('stream').onclick=async()=>{
 $('hour').showModal()
 let ok=false
 try{ok=[204,503].includes((await fetch('/status')).status)}catch{}
 $('gate').textContent=ok?'xAI is paused. Starting this show uses paid Grok text and speech for one hour. Home stops the show. Your key is held in memory only.':'Open the localhost site for live mode.'
 $('secret').hidden=$('begin').hidden=!ok
}
$('hour').onclose=()=>{$('liveKey').value='';$('allowHour').checked=false}
$('dismiss').onclick=()=>$('hour').close()
$('rehearse').onclick=()=>{$('hour').close();watch(false);if(!document.fullscreenElement)fullscreen()}
$('begin').onclick=()=>{
 const key=$('liveKey').value.trim()
 if(!$('allowHour').checked){$('gate').textContent='Confirm paid use for this session first.';return}
 if(!key){$('gate').textContent='Enter your xAI key to start.';return}
 $('hour').close()
 air=true;ctrl.enabled=false;document.body.classList.add('air');$('home').hidden=true
 if(!document.fullscreenElement)fullscreen()
 go(2);reveal();liveHour(key)
}
async function liveHour(key){
 if(session)return
 const guard=session=new AbortController(),signal=guard.signal
 const history=[],queue=[]
 let error='',done=false,started=null,turn=0
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 ctx??=new AudioContext()
 await ctx.resume()
 const elapsed=()=>started===null?0:ctx.currentTime-started
 $('sub').hidden=false
 $('who').textContent='CASTOR × SIRIUS'
 $('words').textContent='Preparing the first exchange…'
 const badge=$('badge').querySelector('b')
 const clock=()=>{let t=Math.floor(Math.min(3600,elapsed()));badge.textContent='AI PARODY  /  '+(started===null?'STANDBY':'LIVE  '+String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'))}
 clock()
 const timer=setInterval(clock,500)
 async function produce(){
  try{
   while(!signal.aborted&&elapsed()<3590){
    if(!play||queue.length>4){await sleep(250);continue}
    const chapter=Math.min(11,Math.floor(elapsed()/300)),ending=elapsed()>3535
    const response=await fetch('/episode',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({token:key,confirmHour:true,voices:cast(),chapter,ending,history:history.slice(-12),mode:'hour'})})
    if(!response.ok)throw Error(response.status===503?'xAI paused':'Grok request failed ('+response.status+')')
    let buffer='',count=0
    for await(const chunk of response.body.pipeThrough(new TextDecoderStream())){
     buffer+=chunk
     while(buffer.includes('\n')){
      const end=buffer.indexOf('\n'),pair=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1)
      if(pair.error)throw Error(pair.error)
      for(const row of pair){
       const audio=await ctx.decodeAudioData(Uint8Array.from(atob(row.sound),c=>c.charCodeAt(0)).buffer)
       history.push((count%2?'Charlie: ':'Joe: ')+row.text)
       queue.push({audio,text:row.text,chapter});count++
      }
     }
    }
    if(count!==8)throw Error('Generation stopped')
   }
  }catch(e){error=e.message}finally{done=true;key=''}
 }
 produce()
 try{
  while(!signal.aborted&&elapsed()<3600){
   if(!play){await sleep(150);continue}
   if(!queue.length){
    if(done)break
    if(turn){$('words').textContent='Next exchange loading…';go(2)}
    await sleep(200);continue
   }
   const {audio,text,chapter}=queue.shift()
   const speed=turn%2?1:1.08
   if(elapsed()+audio.duration/speed+.26>3600)break
   started??=ctx.currentTime
   $('who').textContent=(turn%2?'CHARLIE KIRK':'JOE ROGAN')+'  /  '+chapters[chapter][0].toUpperCase()
   $('words').textContent=text
   go(turn%10===8?2:turn%2)
   source=ctx.createBufferSource();source.buffer=audio;source.playbackRate.value=speed;source.connect(ctx.destination)
   await new Promise(resolve=>{source.onended=resolve;source.start(ctx.currentTime+.26)})
   source=null;turn++
  }
  if(!signal.aborted){
   go(2);$('who').textContent='AI PARODY';$('words').textContent=error||'Thanks for watching The Sauna Debate.'
   if(!error)while(!signal.aborted&&elapsed()<3600)await sleep(150)
   badge.textContent='AI PARODY / OFF AIR'
   clearTimeout(hideTimer);document.body.classList.remove('hide')
  }
 }finally{clearInterval(timer);guard.abort();key=''}
}

