const fs=require('fs'),b=fs.readFileSync('Studio.glb'),end=20+b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,end))
let m=j.materials.find(m=>m.name=='Maple')
m.pbrMetallicRoughness??={}
m.pbrMetallicRoughness.baseColorFactor=[.63,.37,.18,1]
let base=j.animations[0]
for(let clip of j.animations.slice(1)){
 let offset=base.samplers.length
 base.samplers.push(...clip.samplers)
 for(let channel of clip.channels){channel.sampler+=offset;base.channels.push(channel)}
}
base.name='Interview'
j.animations=[base]

let json=Buffer.from(JSON.stringify(j)),pad=Buffer.alloc((4-json.length%4)%4,32),out=Buffer.concat([b.subarray(0,20),json,pad,b.subarray(end)])
out.writeUInt32LE(out.length,8);out.writeUInt32LE(json.length+pad.length,12);fs.writeFileSync('Studio.glb',out)

