# Mientras el juego esta abierto en modo celular, Windows no se suspende solo. Al cerrar el juego todo vuelve a la normalidad.
param([Parameter(Mandatory)][int]$Juego)
Add-Type -Namespace Migraciones -Name Energia -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint estado);'
[void][Migraciones.Energia]::SetThreadExecutionState([uint32]2147483649) # ES_CONTINUOUS + ES_SYSTEM_REQUIRED
Wait-Process -Id $Juego -ErrorAction SilentlyContinue
