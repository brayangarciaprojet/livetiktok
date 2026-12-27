# Mientras el juego esta abierto, Windows no se suspende solo (y desde la PC tampoco se apaga la pantalla, porque se cortaria la imagen del live). Al cerrar el juego todo vuelve a la normalidad.
param([Parameter(Mandatory)][int]$Juego, [int]$Pantalla = 0)
Add-Type -Namespace Migraciones -Name Energia -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint estado);'
$estado = if ($Pantalla) { [uint32]2147483651 } else { [uint32]2147483649 } # ES_CONTINUOUS + ES_SYSTEM_REQUIRED (+ ES_DISPLAY_REQUIRED)
[void][Migraciones.Energia]::SetThreadExecutionState($estado)
Wait-Process -Id $Juego -ErrorAction SilentlyContinue
