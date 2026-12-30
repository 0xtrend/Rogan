Add-Type -AssemblyName System.Speech
$voice=New-Object System.Speech.Synthesis.SpeechSynthesizer
$lines=Get-Content -Raw -Encoding UTF8 site/demo.json | ConvertFrom-Json
for($i=0;$i -lt $lines.Count;$i++){
 $voice.Rate=if($i%2){3}else{2}
 $voice.SetOutputToWaveFile((Join-Path $PWD "site/demo/line$i.wav"))
 $voice.Speak($lines[$i])
 $voice.SetOutputToNull()
}
$voice.Dispose()

