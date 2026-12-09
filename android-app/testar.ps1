# Testa o app Android da Falcon no emulador (celular virtual do Android Studio).
# Uso: powershell -ExecutionPolicy Bypass -File android-app\testar.ps1 [-Gerar] [-Avd Medium_Phone]
#   -Gerar  gera o APK de novo antes (node android-app\build.js)
param([switch]$Gerar, [string]$Avd = 'Medium_Phone')
$ErrorActionPreference = 'Stop'
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$adb = "$sdk\platform-tools\adb.exe"
$emu = "$sdk\emulator\emulator.exe"
$pasta = $PSScriptRoot
$pacote = 'br.com.grupoubique.falcon'

if ($Gerar) {
  Write-Host '== Gerando o APK...'
  node "$pasta\build.js"
  if ($LASTEXITCODE -ne 0) { throw 'O build falhou.' }
}
$apk = Get-ChildItem "$pasta\falcon-*.apk" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $apk) { throw 'Nenhum APK em android-app. Rode com -Gerar.' }

# 1) emulador: abre se nenhum aparelho estiver conectado
$aparelhos = (& $adb devices) | Select-String "`tdevice$"
if (-not $aparelhos) {
  Write-Host "== Abrindo o emulador $Avd..."
  Start-Process -FilePath $emu -ArgumentList "-avd $Avd -netdelay none -netspeed full" -WindowStyle Normal
}
Write-Host '== Esperando o Android terminar de ligar (a primeira vez leva 1 a 3 minutos)...'
$ErrorActionPreference = 'Continue'   # enquanto liga, o adb reclama no stderr: não é erro
$limite = (Get-Date).AddMinutes(6)
do {
  Start-Sleep -Seconds 3
  $ok = (& $adb shell getprop sys.boot_completed 2>&1) | Out-String
  if ((Get-Date) -gt $limite) { throw 'O emulador não terminou de ligar em 6 minutos. Abra o Android Studio > Device Manager e veja se o Medium_Phone liga por lá.' }
} while ($ok.Trim() -ne '1')
$ErrorActionPreference = 'Stop'

# 2) instala (substitui a versão anterior, mantendo o login) e abre
Write-Host "== Instalando $($apk.Name)..."
& $adb install -r $apk.FullName
Write-Host '== Abrindo a Falcon...'
& $adb shell am start -n "$pacote/$pacote.LauncherActivity" | Out-Null
Start-Sleep -Seconds 2
& "$pasta\encaixar.ps1"
Write-Host '== Pronto. Para ver erros da página: chrome://inspect no Chrome do computador.'
