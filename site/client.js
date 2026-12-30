import {rig} from './mouth.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const r=new T.WebGLRenderer({antialias:true}),s=new T.Scene,c=new T.PerspectiveCamera(36,1,.015,35),ctrl=new OrbitControls(c,r.domElement)
const stage=document.getElementById('stage');stage.prepend(r.domElement)
r.toneMapping=T.ACESFilmicToneMapping
r.setPixelRatio(Math.min(2,devicePixelRatio))

s.add(new T.HemisphereLight(0xffe7d9,0x897075,1.05))
for(let [x,y,z,p,h] of [[-.8,2.1,1.4,6,0xffdbbb],[1.5,2,1.8,5,0xe0ecff],[-1,1.9,-1,3,0xff8945],[1,1,1,.4,0xff5522]]){
let l=new T.PointLight(h,p,5);l.position.set(x,y,z);s.add(l)}
let views=[[-.43,1.44,1.81,0,1.18,0,30],[.43,1.44,.15,0,1.18,1.96,30],[2.78,1.94,3.54,-.36,1.03,.79,48],[2.71,1.4,.93,0,1,.95,39],[-2.85,2.21,-1.47,0,1,1,51]]
ctrl.enabled=false
const $=id=>document.getElementById(id)
let angle=2,ctx,sound=false,cc=true,offset=0,state={queue:[],status:'offline'},timer,active,playing
function frame(i){
 angle=i
 const [x,y,z,a,b,d,f]=views[i]
 c.position.set(x,y,z);c.lookAt(a,b,d);c.fov=Math.min(77,Math.max(f,f*1.35/c.aspect));c.updateProjectionMatrix()
}
new ResizeObserver(()=>{
 c.aspect=stage.clientWidth/stage.clientHeight;r.setSize(stage.clientWidth,stage.clientHeight,false);frame(angle)
}).observe(stage)
frame(2)
let cache=new Map()
function silence(){if(playing){playing.stop();playing=null}}
function audio(q){
 if(cache.has(q.id))return
 const job=fetch('/line/'+q.id).then(async response=>{
 if(!response.ok)throw Error()
 const a=new Int16Array(await response.arrayBuffer()),buf=ctx.createBuffer(1,a.length,24000),out=buf.getChannelData(0)
 for(let i=0;i<a.length;i++)out[i]=a[i]/32768
 return buf
 }).catch(()=>{cache.delete(q.id)})
 cache.set(q.id,job)
}
async function poll(){
 const t=Date.now()
 try{
  const fresh=await(await fetch('/state',{signal:AbortSignal.timeout(6000)})).json()
  offset=fresh.now-(t+Date.now())/2;state=fresh
  for(const id of cache.keys())if(!state.queue.some(q=>q.id===id))cache.delete(id)
  if(sound)state.queue.forEach(audio)
 }catch{state={status:'reconnecting',queue:[]}}
 setTimeout(poll,1500)
}
poll()
let lastAudio=''
let mouth
function tick(){
 const t=Date.now()+offset,q=state.queue.find(x=>x.start<=t&&t<x.end)
 mouth(q,t)
 const title=q?.opening?'RECORDED INTRO':state.status==='live'&&!state.queue.some(x=>x.end>t)?'BUFFERING':state.status==='live'&&t>=state.start?'LIVE':state.status==='live'?'STARTING':state.status.toUpperCase()
 $('state').textContent=title+'  /  EPISODE 1  /  AI PARODY'+(q?'  /  '+state.topics[q.chapter].toUpperCase():'')
 if(!q){$('captions').hidden=true;if(!state.queue.length&&angle!==2)frame(2);return}
 if(active!==q.id){
  active=q.id;frame(Number(q.id.split('-')[1])%9===0?2:q.role)
  $('who').textContent=q.role?'CHARLIE KIRK':'JOE ROGAN';$('line').textContent=q.text
 }
 $('captions').hidden=!cc
 if(sound&&lastAudio!==q.id&&cache.has(q.id)){
  lastAudio=q.id
  cache.get(q.id).then(buf=>{
   if(!buf){lastAudio='';return}
   const skip=(Date.now()+offset-q.start)/1000
   if(!sound||active!==q.id||skip>=buf.duration)return
   silence();playing=ctx.createBufferSource();playing.buffer=buf;playing.connect(ctx.destination);playing.start(0,Math.max(0,skip))
  })
 }
}
$('sound').onclick=async()=>{ctx??=new AudioContext();await ctx.resume();sound=!sound;lastAudio='';if(!sound)silence();else state.queue.forEach(audio);$('sound').textContent=sound?'Mute':'Enable sound'}
$('cc').onclick=()=>{cc=!cc;$('cc').textContent=cc?'CC on':'CC off'}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}catch{stage.classList.toggle('big')}}
document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'Exit fullscreen':'⛶ Fullscreen'}
function reveal(){stage.classList.remove('clean');clearTimeout(timer);timer=setTimeout(()=>{if(sound){document.activeElement?.blur();stage.classList.add('clean')}},2500)}
stage.onpointermove=stage.onpointerdown=reveal
new GLTFLoader().load('/Studio.glb',g=>{
 s.add(g.scene);mouth=rig(g.scene);$('load').hidden=true
 const m=new T.AnimationMixer(g.scene);g.animations.forEach(clip=>m.clipAction(clip).play())
 let last=0
 r.setAnimationLoop(time=>{if(time-last<30)return;last=time;tick();m.setTime(((Date.now()+offset)%24400)/1000);r.render(s,c)})
},undefined,()=>{$('load').textContent='Studio unavailable. Reload to try again.'})

