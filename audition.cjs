const fs=require('fs')
let s=fs.readFileSync('panel.html','utf8')
s=s.replace('<label for="guest">',`<section class="audition"><b>HOST AUDITION · FREE SAMPLES</b>
<div class="cast"><button id="helix">▶ Helix · energetic</button><button id="castor">▶ Castor · relaxed</button></div>
<button id="both">▶ Play both</button><button id="compare">Compare script · 2 credits-based tests</button>
<div id="playing" role="status"></div></section>
<label for="guest">`).replace('Compare script · 2 credits-based tests','Same line · 2 paid tests').replace('</style>',`.audition{background:#282124;padding:12px;border-radius:12px;margin-bottom:16px}.audition .cast{margin-bottom:4px}.audition button{font-size:13px;padding:8px}.audition .cast button{flex:1;background:#563124}.audition #both{background:#ff935c;color:black}#playing{color:#ffcbab;margin-top:6px}dialog p{font-size:12px}dialog{padding:18px}dialog h2{margin-bottom:10px}
</style>`)
fs.writeFileSync('panel.html',s)
let v=fs.readFileSync('view.js','utf8').replace('let sample,request','let sample,request,previewAudio').replace('request?.abort();sample?.stop();sample=null',"request?.abort();sample?.stop();sample=null;previewAudio?.pause();previewAudio=null;$('playing').textContent=''").replace('live?1:(guest?', 'live?(guest?1:1.08):(guest?').replace('sample.buffer=audio;sample.connect','sample.buffer=audio;sample.playbackRate.value=role===\'host\'?1.08:1;sample.connect')
fs.writeFileSync('view.js',v)
