# Cozeeclaw installer for Windows (the Mac one is install.sh). Run it from your copy of Cozeeclaw:
#   powershell -ExecutionPolicy Bypass -File install.ps1
# Run it again any time: it restarts the helper. Your projects, chats and settings are never touched.
#
# What it does, the same jobs as install.sh:
#   1. points %USERPROFILE%\.cozeeclaw at this copy (a folder junction; the Mac uses a symlink)
#   2. makes your first project in %USERPROFILE%\Cozeeclaw (once)
#   3. writes settings.json (once)
#   4. checks Claude Code is installed
#   5. registers the "Cozeeclaw Helper" scheduled task (starts at logon, comes back within a minute if it stops, no window) and starts it
#   6. makes Start menu and desktop shortcuts that open Cozeeclaw in Edge as its own app window, then opens it
param([int]$Port = 8600, [switch]$NoOpen)
$ErrorActionPreference = 'Stop'

function Say($m)  { Write-Host "* $m" -ForegroundColor Green }
function Warn($m) { Write-Host "! $m" -ForegroundColor Yellow }
function Stop-Install($m) { Write-Host "x $m" -ForegroundColor Red; exit 1 }
function Write-Utf8($path, $text) { [IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding($false))) }   # no BOM: Python's json can't read one

$Here     = Split-Path -Parent $MyInvocation.MyCommand.Path
$App      = Join-Path $env:USERPROFILE '.cozeeclaw'          # Cozeeclaw itself
$HomeDir  = Join-Path $env:USERPROFILE 'Cozeeclaw'           # your projects
$First    = Join-Path $HomeDir 'My first project'
$TaskName = 'Cozeeclaw Helper'
$Url      = "http://127.0.0.1:$Port/cozeeclaw/"

if (-not (Test-Path (Join-Path $Here 'serve.py'))) { Stop-Install "Run this from your copy of Cozeeclaw (the folder with serve.py)." }

# Python 3.11 or newer; pythonw.exe runs the helper with no window
$py = $null
foreach ($c in @((Get-Command python -ErrorAction SilentlyContinue).Source, (Get-Command py -ErrorAction SilentlyContinue).Source)) {
  if (-not $c -or $c -like '*WindowsApps*') { continue }      # the Microsoft Store stub isn't Python
  try { $exe = & $c -c "import sys; print(sys.executable if sys.version_info >= (3, 11) else '')" 2>$null } catch { $exe = '' }
  if ($exe) { $py = $exe.Trim(); break }
}
if (-not $py) { Stop-Install "Cozeeclaw needs Python 3.11 or newer. Install it with:  winget install Python.Python.3.12   then run this again." }
$pyw = Join-Path (Split-Path $py) 'pythonw.exe'
if (-not (Test-Path $pyw)) { Stop-Install "pythonw.exe is missing beside $py. Reinstall Python from python.org or winget." }
# Pillow shrinks big pictures before Claude sees them (the Mac uses sips); Cozeeclaw runs without it
$eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
try {
  & $py -c "import PIL" 2>&1 | Out-Null
  if ($LASTEXITCODE -ne 0) {
    & $py -m pip install --user --quiet pillow 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { Warn "Pillow didn't install, so big pictures go to Claude full size. Try:  `"$py`" -m pip install --user pillow" }
  }
} catch { Warn "Pillow check skipped: $_" }
$ErrorActionPreference = $eap
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Warn "git is not installed (winget install Git.Git). Cozeeclaw runs without it, but updates and Push to repo need it." }

# 1. Cozeeclaw itself: %USERPROFILE%\.cozeeclaw points to this copy
if (Test-Path $App) {
  $item = Get-Item $App -Force
  if (-not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { Stop-Install "$App already holds another copy of Cozeeclaw. Move it away first, then run this again." }
  if ($item.Target -and ((@($item.Target)[0]).TrimEnd('\') -ne $Here.TrimEnd('\'))) { (Get-Item $App -Force).Delete() }
}
if (-not (Test-Path $App)) { New-Item -ItemType Junction -Path $App -Target $Here | Out-Null }
Say "Using your copy in $Here"

# 2. your first project (made once, never overwritten)
New-Item -ItemType Directory -Force -Path $HomeDir | Out-Null
if (-not (Test-Path $First)) {
  Copy-Item -Recurse (Join-Path $Here 'starter-project') $First
  Say "Made your first project: $First"
}
New-Item -ItemType Directory -Force -Path (Join-Path $Here 'logs'), (Join-Path $Here 'data') | Out-Null
$firstJson = Join-Path $Here 'data\first.json'; $starter = Join-Path $Here 'tools\starter-chats.json'
if (-not (Test-Path $firstJson) -and (Test-Path $starter)) { Copy-Item $starter $firstJson }   # the welcome tour's two example chats; made once

# 3. settings (made once; yours to edit after that)
$settings = Join-Path $Here 'settings.json'
if (-not (Test-Path $settings)) {
  Write-Utf8 $settings @'
{
 "_about": "Cozeeclaw's settings for this PC. Add a project by adding an entry to projects, then restart Cozeeclaw (run install.ps1 again in this folder).",
 "projects": [
  { "key": "first", "name": "My first project", "short": "First project", "folder": "~/Cozeeclaw/My first project", "world": "tokyo" }
 ],
 "files_root": "~/Cozeeclaw",
 "starter": true
}
'@
  Say "Wrote settings.json (world: Tokyo)"
}

# 4. Claude Code: Cozeeclaw hands every message to the `claude` command
if (-not (Get-Command claude -ErrorAction SilentlyContinue) -and -not (Test-Path (Join-Path $env:USERPROFILE '.local\bin\claude.exe'))) {
  Warn "Claude Code is not installed yet, so Cozeeclaw's chats won't answer. Install it with   irm https://claude.ai/install.ps1 | iex   then type claude once to sign in."
}

# 5. the helper: winhelper.pyw keeps serve.py running; Task Scheduler starts it at logon and again if it ever stops
if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) { Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue }
Get-CimInstance Win32_Process -Filter "Name like 'python%'" | Where-Object { $_.CommandLine -and ($_.CommandLine -like "*$Here*serve.py*" -or $_.CommandLine -like "*$Here*winhelper.pyw*") } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 800

$action    = New-ScheduledTaskAction -Execute $pyw -Argument "`"$(Join-Path $Here 'winhelper.pyw')`" $Port" -WorkingDirectory $Here
$trigger   = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
# keep-alive (launchd's KeepAlive): the logon trigger repeats every minute for as long as you're logged on; while the helper runs,
# IgnoreNew makes each repeat do nothing, and if it ever stopped, the next minute starts it again
$trigger.Repetition = (New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 1)).Repetition
$keepAlive = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)   # the same, starting now (a logon trigger's repeats only begin at the next logon)
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
$opts      = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
               -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger @($trigger, $keepAlive) -Principal $principal -Settings $opts `
  -Description "Cozeeclaw's helper: a small local server on 127.0.0.1:$Port (serve.py in $Here)." -Force | Out-Null
Start-ScheduledTask -TaskName $TaskName
Say "Starting Cozeeclaw..."
$ok = $false
for ($i = 0; $i -lt 40; $i++) {
  try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 "http://127.0.0.1:$Port/api/projects" | Out-Null; $ok = $true; break } catch { Start-Sleep -Milliseconds 500 }
}
if (-not $ok) { Stop-Install "Cozeeclaw's helper did not start. Look in $(Join-Path $Here 'logs\helper.err.log')" }

# 6. the app window: Edge in app mode with a profile of its own, so it behaves like a separate app
$edge = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe' -ErrorAction SilentlyContinue).'(default)'
if (-not $edge) { $edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1 }
$profileDir = Join-Path $env:LOCALAPPDATA 'Cozeeclaw\EdgeProfile'
New-Item -ItemType Directory -Force -Path $profileDir | Out-Null
$appArgs = "--app=$Url --user-data-dir=`"$profileDir`" --no-first-run --no-default-browser-check"
$icon = Join-Path $Here 'app\Cozeeclaw.ico'
$shell = New-Object -ComObject WScript.Shell
$links = @((Join-Path ([Environment]::GetFolderPath('Programs')) 'Cozeeclaw.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Cozeeclaw.lnk'))
if ($edge) {
  foreach ($lnk in $links) {
    $s = $shell.CreateShortcut($lnk)
    $s.TargetPath = $edge; $s.Arguments = $appArgs; $s.WorkingDirectory = $Here
    $s.Description = 'Cozeeclaw'; if (Test-Path $icon) { $s.IconLocation = "$icon,0" }
    $s.Save()
  }
  Say "Cozeeclaw is in your Start menu and on your desktop."
} else {
  Warn "Microsoft Edge wasn't found, so there are no shortcuts. Open $Url in your browser."
}

if (-not $NoOpen) {
  if ($edge) { Start-Process $edge -ArgumentList $appArgs } else { Start-Process $Url }
  Say "Cozeeclaw is open."
}
Say "Your projects live in $HomeDir. Settings: $settings"
