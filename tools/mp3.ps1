param([string]$In,[string]$Out,[int]$Kbps=64)
# Convert WAV to mono MP3 with the encoder built into Windows
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Transcoding.MediaTranscoder,Windows.Media.Transcoding,ContentType=WindowsRuntime]
$null=[Windows.Media.Transcoding.PrepareTranscodeResult,Windows.Media.Transcoding,ContentType=WindowsRuntime]
$null=[Windows.Media.MediaProperties.MediaEncodingProfile,Windows.Media.MediaProperties,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFolder,Windows.Storage,ContentType=WindowsRuntime]
$ext=[System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1}
$op=$ext|Where-Object{$_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'}|Select-Object -First 1
$ap=$ext|Where-Object{$_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1'}|Select-Object -First 1
function Wait-Op($o,$t){$k=$op.MakeGenericMethod($t).Invoke($null,@($o));$k.Wait();$k.Result}
$null=New-Item -ItemType Directory -Force $Out
$dir=Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync((Resolve-Path $Out).Path)) ([Windows.Storage.StorageFolder])
$p=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Medium)
$p.Audio.Bitrate=$Kbps*1000;$p.Audio.ChannelCount=1;$p.Audio.SampleRate=44100
foreach($f in Get-ChildItem $In -Filter *.wav){
  $src=Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($f.FullName)) ([Windows.Storage.StorageFile])
  $dst=Wait-Op ($dir.CreateFileAsync($f.BaseName+'.mp3',[Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $r=Wait-Op ((New-Object Windows.Media.Transcoding.MediaTranscoder).PrepareFileTranscodeAsync($src,$dst,$p)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if(-not $r.CanTranscode){throw "$($f.Name): $($r.FailureReason)"}
  $ap.MakeGenericMethod([double]).Invoke($null,@($r.TranscodeAsync())).Wait()
}
$m=Get-ChildItem $Out -Filter *.mp3|Measure-Object Length -Sum -Minimum
"{0} files, {1:N2} MB, min {2} bytes" -f $m.Count,($m.Sum/1MB),$m.Minimum
