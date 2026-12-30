import {MathUtils} from 'three'
const smooth=MathUtils.smoothstep
export function rig(root){
 const jobs=[]
 root.traverse(mesh=>{
  const name=mesh.material?.name
  if(!['Wolf3D_Avatar','AvatarHead','AvatarTeethLower'].includes(name))return
  const guest=name!=='Wolf3D_Avatar',teeth=name==='AvatarTeethLower'
  const pos=mesh.geometry.attributes.position
  const verts=[]
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const height=guest?y:-z,depth=guest?z:-y
   const dy=height-(guest?1.2461:1.65485)
   const side=Math.abs(x)
   if(!teeth&&(side>.078||dy<-.085||dy>.022||depth>(guest?1.924:.426)))continue
   const jaw=(1-smooth(side,.012,.073))*(1-smooth(depth,guest?1.852:.35,guest?1.924:.426))*smooth(dy,-.085,-.04)
   const center=1-smooth(side,.004,.031)
   const lip=1-smooth(Math.abs(dy),.002,.016)
   const bottom=1-smooth(dy,-.00045,.00045)
   const open=teeth?.009:jaw*(bottom*(.009+.004*center*lip)-.0018*(1-bottom)*lip*center)
   const retract=teeth?.001:jaw*.0015*bottom
   if(open||retract)verts.push([i,x,y,z,open,retract,teeth?0:x*center*lip*.085])
  }
  let prev=-1
  jobs.push((role,value)=>{
   const a=role===Number(guest)?value:0
   if(a===prev)return
   prev=a
   for(const [i,x,y,z,open,retract,purse] of verts){
    pos.setXYZ(i,x-a*purse,y+a*(guest?-open:-retract),z+a*(guest?retract:open))
   }
   pos.needsUpdate=true
  })
 })
 return (q,time)=>{
  const frame=q?(time-q.start)/20:0,i=Math.floor(frame)
  const v=q?.mouth||[],t=frame-i
  const value=((v[i]||0)*(1-t)+(v[i+1]||0)*t)/100
  for(const move of jobs)move(q?.role,value)
 }
}
