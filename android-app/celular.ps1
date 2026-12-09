# "Celular" leve para testar a Falcon sem emulador: uma janela do Chrome do tamanho de um
# celular, sem barra de endereço, encaixada à direita do VS Code e sempre por cima.
# Usa o seu Chrome (já logado). Mostra o mesmo que o app Android mostra, que é o site.
# Uso: powershell -ExecutionPolicy Bypass -File android-app\celular.ps1 [-Url ...] [-Largura 412]
param([string]$Url = 'https://falcon.grupoubique.com.br/?app=android', [int]$Largura = 412)
$chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { throw 'Não achei o Google Chrome instalado.' }
Start-Process -FilePath $chrome -ArgumentList "--app=$Url", "--window-size=$Largura,880"
# espera a janela aparecer com o título da Falcon e encaixa
$fim = (Get-Date).AddSeconds(20)
do { Start-Sleep -Milliseconds 800; $ok = Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -match '^Falcon' } } while (-not $ok -and (Get-Date) -lt $fim)
& "$PSScriptRoot\encaixar.ps1" -Titulo '^Falcon' -Largura $Largura
