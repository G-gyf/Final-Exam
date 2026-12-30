Add-Type -AssemblyName System.Runtime.WindowsRuntime
$e=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]::TryCreateFromUserProfileLanguages()
$m=([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetGenericArguments().Count -eq 1})[0]
function Wait-Result($o,$type){$m.MakeGenericMethod($type).Invoke($null,@($o)).GetAwaiter().GetResult()}
Get-ChildItem *\核校\*.png |Sort-Object Name -Descending|ForEach-Object {
$f=Wait-Result ([Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]::GetFileFromPathAsync($_.FullName)) ([Windows.Storage.StorageFile])
$s=Wait-Result ($f.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime])
$d=Wait-Result ([Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder])
$b=Wait-Result ($d.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime])
$r=Wait-Result ($e.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult,Windows.Media.Ocr,ContentType=WindowsRuntime])
($_.BaseName+' '+($r.Text -replace ' ',''))|Add-Content -Encoding UTF8 slides.txt
$b.Dispose();$s.Dispose()
}
