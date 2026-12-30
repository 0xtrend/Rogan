const b=require('fs').readFileSync('site/public/Studio.glb'),j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
for(let n of j.nodes.filter(n=>['Object_76','Object_11'].includes(n.name))){
let p=j.meshes[n.mesh].primitives[0],a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],vs=[]
for(let i=0;i<a.count;i++){
 let [x,y,z]=[0,4,8].map(k=>Math.round(b.readFloatLE(28+b.readUInt32LE(12)+v.byteOffset+(a.byteOffset||0)+i*(v.byteStride||12)+k)*10000)/10)
 if(Math.abs(x)<4&&(n.name==='Object_76'?z<-1570:y>1210&&y<1290&&z<1850))vs.push([x,y,z])
}
console.log(n.name,vs.filter(([x,y,z])=>Math.abs(x)<1.6&&(z<0?y>-349&&z>-1685:y<1258)).map(([x,y,z])=>z<0?[-z,-y]:[y,z]).sort((a,b)=>a[0]-b[0]).map(v=>v.join('/')).join(' '))
}

