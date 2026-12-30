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
let angle=2,ctx,sound=false,cc=true,offset=0,state={queue:[],status:'offline'},timer,active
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
const playing=new Map()
const clock=()=>Date.now()+offset
function silence(){for(const p of playing.values())p.source.stop();playing.clear()}
// Lines are queued on the audio clock ahead of time, so slow 3D frames or a hidden tab cannot delay the voice.
function schedule(q,buf){
 if(!buf||!sound||playing.has(q.id))return
 const lead=(q.start-clock())/1000
 if(-lead>=buf.duration-.05)return
 const source=ctx.createBufferSource(),when=ctx.currentTime+Math.max(0,lead),skip=Math.max(0,-lead)
 source.buffer=buf;source.connect(ctx.destination);source.start(when,skip)
 playing.set(q.id,{source,zero:when-skip,start:q.start})
 source.onended=()=>{if(playing.get(q.id)?.source===source)playing.delete(q.id)}
}
function audio(q){
 if(q.start-clock()>30000||q.end<clock())return
 if(!cache.has(q.id))cache.set(q.id,fetch('/line/'+q.id).then(async response=>{
  if(!response.ok)throw Error()
  const a=new Int16Array(await response.arrayBuffer()),buf=ctx.createBuffer(1,a.length,24000),out=buf.getChannelData(0)
  for(let i=0;i<a.length;i++)out[i]=a[i]/32768
  return buf
 }).catch(()=>{cache.delete(q.id)}))
 cache.get(q.id).then(buf=>schedule(q,buf))
}
function listen(){
 if(!sound)return
 if(ctx.state!=='running')ctx.resume()
 // After sleep or an interrupted audio device, put the voices back in step.
 for(const p of playing.values())if(Math.abs(p.start+(ctx.currentTime-p.zero)*1000-clock())>250){silence();break}
 state.queue.forEach(audio)
}
let best=Infinity
async function poll(){
 const t=Date.now()
 try{
  const fresh=await(await fetch('/state',{signal:AbortSignal.timeout(6000)})).json(),trip=Date.now()-t
  // Trust the quickest round trip so the clock does not jump around between polls.
  best+=2
  if(trip<=best){best=trip;offset=fresh.now-(t+trip/2)}
  state=fresh
  const ids=new Set(state.queue.map(q=>q.id))
  for(const id of cache.keys())if(!ids.has(id))cache.delete(id)
  for(const [id,p] of playing)if(!ids.has(id)){p.source.stop();playing.delete(id)}
 }catch{
  // One missed update should not cut off lines that are already loaded.
  if(!state.queue.some(q=>q.end>clock()))state={status:'reconnecting',queue:[]}
 }
 listen()
 setTimeout(poll,1500)
}
poll()
let label=''
let mouth
function tick(){
 const t=clock()-(sound?(ctx.outputLatency||0)*1000:0),q=state.queue.find(x=>x.start<=t&&t<x.end)
 mouth(q,t)
 const title=state.status==='live'&&!state.queue.some(x=>x.end>t)?'BUFFERING':state.status==='live'&&t>=state.start?'LIVE':state.status==='live'?'STARTING':state.status.toUpperCase()
 const next=title+'  /  EPISODE 1  /  AI PARODY'+(q?'  /  '+state.topics[q.chapter].toUpperCase():'')
 if(next!==label)$('state').textContent=label=next
 if(!q){$('captions').hidden=true;if(!state.queue.length&&angle!==2)frame(2);return}
 if(active!==q.id){
  active=q.id;frame(Number(q.id.split('-')[1])%9===0?2:q.role)
  $('who').textContent=q.role?'CHARLIE KIRK':'JOE ROGAN';$('line').textContent=q.text
 }
 $('captions').hidden=!cc
}
$('sound').onclick=async()=>{ctx??=new AudioContext();await ctx.resume();sound=!sound;if(!sound)silence();else listen();$('sound').textContent=sound?'Mute':'Enable sound'}
$('cc').onclick=()=>{cc=!cc;$('cc').textContent=cc?'CC on':'CC off'}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}catch{stage.classList.toggle('big')}}
document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'Exit fullscreen':'⛶ Fullscreen'}
function reveal(){stage.classList.remove('clean');clearTimeout(timer);timer=setTimeout(()=>{if(sound){document.activeElement?.blur();stage.classList.add('clean')}},2500)}
stage.onpointermove=stage.onpointerdown=reveal
new GLTFLoader().load('/Studio.glb',g=>{
 s.add(g.scene);mouth=rig(g.scene);$('load').hidden=true
 const m=new T.AnimationMixer(g.scene);g.animations.forEach(clip=>m.clipAction(clip).play())
 let last=0,slow=0,ratio=r.getPixelRatio()
 r.setAnimationLoop(time=>{if(time-last<30)return;const took=time-last;last=time
  // Lower the picture resolution on devices that cannot keep up, so lips stay with the voice.
  if(took<1000)slow=took>50?slow+1:Math.max(0,slow-1)
  if(slow>45&&ratio>.6){ratio=Math.max(.6,ratio*.75);r.setPixelRatio(ratio);slow=0}
  tick();m.setTime(((Date.now()+offset)%24400)/1000);r.render(s,c)})
},undefined,()=>{$('load').textContent='Studio unavailable. Reload to try again.'})

