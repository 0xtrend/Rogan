function envelope(audio){
 const levels=[]
 for(let i=0;i<audio.length;i+=960){
  let sum=0,n=0
  for(let j=i;j<Math.min(audio.length,i+960);j+=2){
   const v=audio.readInt16LE(j)/32768
   sum+=v*v;n++
  }
  levels.push(Math.sqrt(sum/n))
 }
 const ref=Math.max(.025,[...levels].sort((a,b)=>a-b)[Math.floor(levels.length*.95)])
 return levels.map((v,i)=>{
  const energy=v*.55+(levels[i-1]||0)*.20+(levels[i+1]||0)*.25
  return Math.round(100*Math.min(1,Math.max(0,(energy/ref-.045)*1.23)**.68))
 })
}
module.exports=envelope
