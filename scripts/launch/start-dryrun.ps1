# Starts DryRun with one click: the app server (rebuilt only when the code changed), Docker services in
# parallel, then opens the app in its own window. Closing this console window stops DryRun.
# Run by the desktop shortcut (see make-shortcut.ps1). Windows PowerShell 5.1 compatible; keep this file ASCII.
#
# Speed: the lean standalone server (.next/standalone/server.js) boots in about a second and uses less memory
# than `next start`; Docker is skipped when the database and code runner already answer; the server starts while
# Docker is still coming up.

# 'Continue', not 'Stop': in Windows PowerShell 5.1 a native command that writes to stderr (docker, git, npm
# progress output) would otherwise throw. Every step checks $LASTEXITCODE instead.
$ErrorActionPreference = 'Continue'
# Decode native output (git diff) as UTF-8 in every console, so the build stamp below is the same everywhere.
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $Root
$Port = 3000
$Url = "http://localhost:$Port"
$Standalone = Join-Path $Root '.next\standalone'
$Host.UI.RawUI.WindowTitle = 'DryRun server (close this window to stop DryRun)'
$LogFile = Join-Path $env:TEMP 'dryrun-launcher.log'
try { Start-Transcript -Path $LogFile -Force | Out-Null } catch { }
$T0 = Get-Date

function Say([string]$msg) { Write-Host ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $msg) }

function Fail([string]$msg) {
  Write-Host ''
  Write-Host "DryRun could not start: $msg" -ForegroundColor Red
  Write-Host "A log of this run is in $LogFile"
  Read-Host 'Press Enter to close'
  exit 1
}

function Test-Url([string]$u) {
  try { $null = Invoke-WebRequest -UseBasicParsing -Uri $u -TimeoutSec 3 -MaximumRedirection 0; return $true }
  catch { return [bool]($_.Exception.Response) } # any HTTP answer (a redirect or an error page) means the server is up
}

function Test-Port([int]$p) {
  $c = New-Object System.Net.Sockets.TcpClient
  try { $iar = $c.BeginConnect('127.0.0.1', $p, $null, $null); return ($iar.AsyncWaitHandle.WaitOne(300) -and $c.Connected) }
  catch { return $false } finally { $c.Close() }
}

function Open-App {
  $edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($edge) { Start-Process $edge "--app=$Url/dashboard" } else { Start-Process "$Url/dashboard" }
}

Add-Type -Namespace DryRun -Name Win -MemberDefinition @'
[DllImport("kernel32.dll")] public static extern System.IntPtr GetConsoleWindow();
[DllImport("user32.dll")] public static extern bool ShowWindow(System.IntPtr hWnd, int nCmdShow);
'@
function Minimize-Console { [void][DryRun.Win]::ShowWindow([DryRun.Win]::GetConsoleWindow(), 6) }

trap { Fail ("unexpected error: " + $_.Exception.Message) }

# Already running (another click, or a dev server on the same port)? Just open it.
if (Test-Port $Port) {
  Say 'DryRun is already running; opening it.'
  Open-App
  exit 0
}

# 1. Build the app if the code changed since the last build (the stamp covers the commit and local edits to
#    files that end up in the build; docs, scripts, tests and the large pool files are left out).
$stampFile = Join-Path $Root '.next\dryrun-build-stamp'
$exclude = @('.', ':!content/pool', ':!content/verification', ':!docs', ':!scripts', ':!tests')
function Get-GitQuiet { $old = $ErrorActionPreference; $ErrorActionPreference = 'SilentlyContinue'; $out = & git @args 2>$null; $ErrorActionPreference = $old; ($out -join "`n") }
$state = (Get-GitQuiet rev-parse HEAD) + "`n" + (Get-GitQuiet status --porcelain -- @exclude) + "`n" + (Get-GitQuiet diff HEAD -- @exclude)
$sha = [System.Security.Cryptography.SHA256]::Create()
$stamp = [System.BitConverter]::ToString($sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($state))).Replace('-', '')
$built = (Test-Path (Join-Path $Standalone 'server.js')) -and (Test-Path (Join-Path $Standalone '.next\static')) -and
  (Test-Path $stampFile) -and ((Get-Content $stampFile -Raw).Trim() -eq $stamp)
if (-not $built) {
  Say 'The code changed since the last build: building DryRun (a few minutes, only after updates)...'
  & npm.cmd run build
  if ($LASTEXITCODE -ne 0) { Fail 'the build failed (see the messages above).' }
  # The standalone server serves static files and public/ from its own folder.
  Copy-Item -Recurse -Force (Join-Path $Root '.next\static') (Join-Path $Standalone '.next\static')
  if (Test-Path (Join-Path $Standalone 'public')) { Remove-Item -Recurse -Force (Join-Path $Standalone 'public') }
  Copy-Item -Recurse -Force (Join-Path $Root 'public') (Join-Path $Standalone 'public')
  Set-Content -Path $stampFile -Value $stamp -Encoding ascii
}
# Keys and the admin password live in .env.local; the standalone server reads it from its own folder.
if (Test-Path (Join-Path $Root '.env.local')) { Copy-Item -Force (Join-Path $Root '.env.local') (Join-Path $Standalone '.env.local') }

# 2. Start the server now (it needs the database only when a page is requested), then make sure Docker is up.
Say "Starting DryRun on $Url ..."
$env:PORT = "$Port"
$env:HOSTNAME = 'localhost'
$server = Start-Process -FilePath 'node.exe' -ArgumentList 'server.js' -WorkingDirectory $Standalone -NoNewWindow -PassThru

if ((Test-Port 5435) -and (Test-Port 2000)) {
  Say 'The database and code runner are already running.'
} else {
  & docker info *> $null
  if ($LASTEXITCODE -ne 0) {
    $dd = "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
    if (-not (Test-Path $dd)) { Fail 'Docker Desktop is not installed or not running.' }
    Say 'Starting Docker Desktop (this can take a minute)...'
    Start-Process $dd
    $deadline = (Get-Date).AddMinutes(4)
    do {
      Start-Sleep -Seconds 2
      & docker info *> $null
    } while ($LASTEXITCODE -ne 0 -and (Get-Date) -lt $deadline)
    if ($LASTEXITCODE -ne 0) { Fail 'Docker did not start within 4 minutes.' }
  }
  Say 'Starting the database and the code runner...'
  & docker compose up -d postgres piston
  if ($LASTEXITCODE -ne 0) { Fail 'docker compose up failed (see the messages above).' }
  $deadline = (Get-Date).AddMinutes(2)
  while (-not (Test-Port 5435) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 500 }
  if (-not (Test-Port 5435)) { Fail 'the database did not come up on port 5435.' }
}

# 3. Open the app once the server answers, then get out of the way.
$deadline = (Get-Date).AddMinutes(2)
while (-not (Test-Url "$Url/start") -and -not $server.HasExited -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 200 }
if ($server.HasExited) { Fail 'the server stopped right after starting (see the messages above).' }
if (-not (Test-Url "$Url/start")) { Fail 'the server did not answer within 2 minutes.' }

Say ("DryRun is ready ({0:N1}s). Keep this window open while you study; close it to stop DryRun." -f ((Get-Date) - $T0).TotalSeconds)
Open-App
Start-Sleep -Seconds 2
Minimize-Console
$server.WaitForExit()
