# Encaixa a janela do emulador na lateral direita do VS Code, sempre por cima,
# para o celular ficar "dentro" do editor enquanto você testa.
# Uso: powershell -ExecutionPolicy Bypass -File android-app\encaixar.ps1 [-Soltar]
#   -Soltar  tira o "sempre por cima"
param([switch]$Soltar, [int]$Largura = 0, [string]$Titulo = '^Android Emulator')
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class Jan {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc f, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int hh, uint f);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  public struct RECT { public int L, T, R, B; }
}
"@
function Achar([string]$padrao) {
  $script:achado = [IntPtr]::Zero
  [Jan]::EnumWindows({ param($h, $l)
    if ([Jan]::IsWindowVisible($h)) {
      $sb = New-Object System.Text.StringBuilder 512; [void][Jan]::GetWindowText($h, $sb, 512)
      if ($sb.ToString() -match $padrao) { $script:achado = $h; return $false }
    }
    return $true }, [IntPtr]::Zero) | Out-Null
  return $script:achado
}
$emu = Achar $Titulo
if ($emu -eq [IntPtr]::Zero) { throw 'Não achei a janela ($Titulo). Abra antes o celular ou o emulador.' }
$TOPMOST = [IntPtr](-1); $NOTOPMOST = [IntPtr](-2)
if ($Soltar) { [Jan]::SetWindowPos($emu, $NOTOPMOST, 0, 0, 0, 0, 0x0003) | Out-Null; Write-Host 'Janela solta.'; return }

$code = Achar 'Visual Studio Code$'
[Jan]::ShowWindow($emu, 9) | Out-Null   # restaura se estiver minimizado
if ($code -ne [IntPtr]::Zero) { $r = New-Object Jan+RECT; [Jan]::GetWindowRect($code, [ref]$r) | Out-Null }
else { Add-Type -AssemblyName System.Windows.Forms; $a = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea; $r = New-Object Jan+RECT; $r.L = $a.Left; $r.T = $a.Top; $r.R = $a.Right; $r.B = $a.Bottom }
# celular 9:20 com a barra de ferramentas do emulador ao lado (~70 px)
$alt = ($r.B - $r.T) - 70
$larg = if ($Largura -gt 0) { $Largura } else { [int]($alt * 9 / 20) + 70 }
if ($Largura -gt 0) { $alt = [Math]::Min($alt, [int]($Largura * 2.17)) }
$x = $r.R - $larg - 12; $y = $r.T + 40
[Jan]::SetWindowPos($emu, $TOPMOST, $x, $y, $larg, $alt, 0x0040) | Out-Null
Write-Host "Janela encaixada à direita do VS Code ($larg x $alt), sempre por cima. Para soltar: encaixar.ps1 -Soltar"
