import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,Vector3} from 'three'
import fs from 'node:fs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1})
let b=Buffer.from(fs.readFileSync('Studio.html','utf8').split('id=data>')[1].split('<')[0],'base64')
let g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
let m=new AnimationMixer(g.scene);g.animations.forEach(clip=>m.clipAction(clip).play())
console.log(g.animations[0].duration)
for(let t of [0,5,12,19]){m.setTime(t);g.scene.updateMatrixWorld();console.log(t,...['Head_06','LeftHand_013','LeftHand_017','LeftEye_09'].map(n=>g.scene.getObjectByName(n)?.getWorldPosition(new Vector3()).toArray().map(x=>x.toFixed(2))))}


