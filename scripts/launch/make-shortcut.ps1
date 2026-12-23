# Creates (or refreshes) the "DryRun" shortcut on the desktop. Run once:
#   powershell -ExecutionPolicy Bypass -File scripts\launch\make-shortcut.ps1
# Windows PowerShell 5.1 compatible; keep this file ASCII.

$launcher = Join-Path $PSScriptRoot 'start-dryrun.ps1'
$icon = Join-Path $PSScriptRoot 'dryrun.ico'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$desktop = [Environment]::GetFolderPath('Desktop')
$path = Join-Path $desktop 'DryRun.lnk'

$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($path)
$lnk.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
$lnk.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$launcher`""
$lnk.WorkingDirectory = $root
$lnk.IconLocation = "$icon,0"
$lnk.Description = 'Start DryRun (SEBI Grade A IT, Phase 2 preparation)'
$lnk.WindowStyle = 1
$lnk.Save()
Write-Host "Created $path"
