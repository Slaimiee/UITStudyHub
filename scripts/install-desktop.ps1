# Install the locally built desktop preview for the current Windows account.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$source = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\src-tauri\target\debug\uitstudyhub.exe')).Path
$desktop = [Environment]::GetFolderPath('DesktopDirectory')
if (!$desktop -or !(Test-Path -LiteralPath $desktop -PathType Container)) { throw 'Desktop not found.' }
$folder = Join-Path $env:LOCALAPPDATA 'Programs\UITStudyHub'
$target = Join-Path $folder 'UITStudyHub.exe'
$bytes = [IO.File]::ReadAllBytes($source)
$pe = [BitConverter]::ToInt32($bytes, 60)
if ([BitConverter]::ToUInt16($bytes, $pe + 92) -ne 2) { throw 'Build the Windows GUI first.' }
$links = @(
    @{ Name = 'UITStudyHub'; Args = '' },
    @{ Name = 'UITStudyHub - QA 19'; Args = '--qa19' }
)
$shell = New-Object -ComObject WScript.Shell
foreach ($link in $links) {
    $path = Join-Path $desktop ($link.Name + '.lnk')
    if ((Test-Path -LiteralPath $path) -and $shell.CreateShortcut($path).TargetPath -ne $target) {
        throw "An unrelated shortcut already exists at $path"
    }
}
if ((Test-Path -LiteralPath $folder) -and (Get-Item -LiteralPath $folder).LinkType) { throw 'Unexpected install link.' }
if ((Test-Path -LiteralPath $target) -and (Get-Item -LiteralPath $target).LinkType) { throw 'Unexpected executable link.' }
[void][IO.Directory]::CreateDirectory($folder)
if (!(Test-Path -LiteralPath $target) -or (Get-FileHash -LiteralPath $source).Hash -ne (Get-FileHash -LiteralPath $target).Hash) {
    $staged = Join-Path $folder ([guid]::NewGuid().ToString() + '.tmp')
    Copy-Item -LiteralPath $source -Destination $staged
    if ((Get-FileHash -LiteralPath $staged).Hash -ne (Get-FileHash -LiteralPath $source).Hash) { throw 'Copy mismatch.' }
    if (Test-Path -LiteralPath $target) {
        [IO.File]::Replace($staged, $target, (Join-Path $folder 'previous.exe'))
    } else {
        [IO.File]::Move($staged, $target)
    }
}
foreach ($link in $links) {
    $path = Join-Path $desktop ($link.Name + '.lnk')
    $shortcut = $shell.CreateShortcut($path)
    $shortcut.TargetPath = $target
    $shortcut.Arguments = $link.Args
    $shortcut.WorkingDirectory = $folder
    $shortcut.Description = $link.Name
    $shortcut.IconLocation = "$target,0"
    $shortcut.Save()
    $check = $shell.CreateShortcut($path)
    if ($check.TargetPath -ne $target -or $check.Arguments -ne $link.Args) { throw "Shortcut mismatch at $path" }
    Write-Output "Verified $path"
}
