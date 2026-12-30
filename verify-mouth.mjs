import {rig} from './site/mouth.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import fs from 'fs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1})
const b=fs.readFileSync('site/public/Studio.glb')
const g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
const move=rig(g.scene),data=[]
g.scene.traverse(x=>{if(['Wolf3D_Avatar','AvatarHead'].includes(x.material?.name)){const a=x.geometry.attributes.position.array;data.push([x.material.name,a,a.slice()])}})
for(const role of [0,1,null]){
 move(role===null?null:{start:0,role,mouth:[90]},0)
 for(const [name,a,rest] of data){
  let change=a.some((v,i)=>v!==rest[i])
  console.log(role,name,change)
  if(change!==(role===(name==='AvatarHead'?1:0)))throw Error('wrong speaker')
 }
}
