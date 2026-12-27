# Agranda la ventana del juego a la medida real del live (1080x1920 o 720x1280, segun config.json), aunque no entre en la pantalla.
# La cuida un minuto: mientras el juego carga, Chrome puede volver a achicarla.
# Solo toca la ventana que se llama "Migraciones LIVE". No cambia nada mas en la PC.
param([int]$Ancho = 720, [string]$Titulo = 'Migraciones LIVE', [int]$Espera = 60, [int]$Cuida = 60)
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class Ventana {
  public struct Caja { public int Izq, Arr, Der, Aba; }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowW(string clase, string titulo);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowExW(IntPtr padre, IntPtr despues, string clase, string titulo);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr v, out Caja c);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr v, IntPtr z, int x, int y, int ancho, int alto, uint modo);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr v);
}
'@
[void][Ventana]::SetProcessDPIAware()
$Alto = [int]($Ancho * 16 / 9)
$clase = 'Chrome_WidgetWin_1'
$fin = (Get-Date).AddSeconds($Espera)
$v = [IntPtr]::Zero
while ($v -eq [IntPtr]::Zero -and (Get-Date) -lt $fin) { Start-Sleep -Milliseconds 400; $v = [Ventana]::FindWindowW($clase, $Titulo) }
if ($v -eq [IntPtr]::Zero) { Write-Output 'No se encontro la ventana del juego'; exit 1 }
Start-Sleep -Seconds 2
# Que se vea y salga al frente. Con SetWindowPos (0x43 = mostrar) y no con ShowWindow: este programa arranca oculto y Windows convierte su primer ShowWindow en ocultar
[void][Ventana]::SetWindowPos($v, [IntPtr]::Zero, 0, 0, 0, 0, 0x43); [void][Ventana]::SetForegroundWindow($v)
$veces = 0; $bien = 0; $fin = (Get-Date).AddSeconds($Cuida)
while ((Get-Date) -lt $fin -and $veces -lt 40) {
  $todo = New-Object Ventana+Caja; $pagina = New-Object Ventana+Caja
  $p = [Ventana]::FindWindowExW($v, [IntPtr]::Zero, 'Chrome_RenderWidgetHostHWND', [NullString]::Value)
  if (-not [Ventana]::GetWindowRect($v, [ref]$todo)) { break } # la cerraron
  $dx = 16; $dy = 40
  if ($p -ne [IntPtr]::Zero -and [Ventana]::GetWindowRect($p, [ref]$pagina)) {
    $dx = ($todo.Der - $todo.Izq) - ($pagina.Der - $pagina.Izq); $dy = ($todo.Aba - $todo.Arr) - ($pagina.Aba - $pagina.Arr)
    if (($pagina.Der - $pagina.Izq) -eq $Ancho -and ($pagina.Aba - $pagina.Arr) -eq $Alto) { $bien++; Start-Sleep -Seconds 2; continue }
  }
  # 0x0414: no cambia el orden, no la activa y no le pregunta al navegador si acepta (si no, la recorta al alto de la pantalla)
  [void][Ventana]::SetWindowPos($v, [IntPtr]::Zero, 0, 0, $Ancho + $dx, $Alto + $dy, 0x0414)
  $veces++; Start-Sleep -Milliseconds 900
}
[void][Ventana]::GetWindowRect($v, [ref]$todo)
Write-Output ("ventana {0}x{1} pagina {2}x{3}, cambios {4}" -f ($todo.Der - $todo.Izq), ($todo.Aba - $todo.Arr), ($pagina.Der - $pagina.Izq), ($pagina.Aba - $pagina.Arr), $veces)
