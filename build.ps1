$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
$dir = Join-Path $PSScriptRoot 'dist\CacheSpark'
New-Item -ItemType Directory -Force -Path '.build',$dir | Out-Null
if (!(Test-Path .build/webview.zip)) {
 Invoke-WebRequest -UseBasicParsing 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3650.58/microsoft.web.webview2.1.0.3650.58.nupkg' -OutFile .build/webview.zip
}
$hash = [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([IO.File]::ReadAllBytes((Resolve-Path .build/webview.zip).Path))).Replace('-','')
if ($hash -ne '911A472128C82AC8BAA0C486C23342CC9DD6E7DC50D754E676726642CA065C60') {throw 'WebView2 package mismatch'}
tar -xf .build/webview.zip -C .build lib/net462 runtimes/win-x64/native/WebView2Loader.dll LICENSE.txt
if ($LASTEXITCODE) {throw "SDK unpack failed"}
Copy-Item -Path .build/lib/net462/Microsoft.Web.WebView2.Core.dll,.build/lib/net462/Microsoft.Web.WebView2.WinForms.dll,.build/runtimes/win-x64/native/WebView2Loader.dll -Destination $dir
Copy-Item .build/LICENSE.txt "$dir/WebView2-LICENSE.txt"
$core = "$dir\Microsoft.Web.WebView2.Core.dll"
$forms = "$dir\Microsoft.Web.WebView2.WinForms.dll"
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /win32icon:CacheSpark.ico /target:winexe /platform:x64 "/out:$dir\CacheSpark.exe" "/reference:$core" "/reference:$forms" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll Desktop.cs
if ($LASTEXITCODE) {throw 'Compile failed'}
Copy-Item -LiteralPath (Get-Command node.exe).Source -Destination "$dir/node.exe"
Copy-Item -Path 'index.html','cachespark.svg','CacheSpark.ico','screen.css','main.js','locale.js','appearance.js','insights.js','neuron.js','package*.json','server.mjs','projects.mjs','settings.mjs','semantics.mjs','memory.mjs','physics.mjs','indexer.mjs','document.mjs','compare.mjs','brain.mjs','organize.mjs','launch.mjs','mcp.mjs','auto.mjs','usage.mjs','benchmark.mjs','model.mjs','LICENSE','README.md' -Destination $dir
Copy-Item -Path 'identity.js','magnitude.mjs' -Destination $dir
Copy-Item -Path 'plugins/cachespark/bridge.mjs' -Destination $dir
foreach($folder in @('node_modules','models','docs','examples')){
 if (!(Test-Path $folder)){throw "Missing $folder"}
 robocopy $folder "$dir\$folder" /E /XD .cachespark /NFL /NDL /NJH /NJS /NP | Out-Null
 if ($LASTEXITCODE -ge 8) {throw 'Copy failed'}
}
Write-Output "$dir\CacheSpark.exe"
