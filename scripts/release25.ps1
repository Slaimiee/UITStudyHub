# Windows PowerShell 5.1, built-in .NET Framework 4.8; no downloaded build tools.
[CmdletBinding()]
param(
    [ValidateSet('Package','Test')][string]$Mode = 'Test',
    [string]$Binary,
    [string]$Previous,
    [string]$FixtureVault
)
$ErrorActionPreference = 'Stop'
if (!$Binary) { $Binary = Join-Path $PSScriptRoot '..\src-tauri\target\release\uitstudyhub.exe' }
if ($Previous) { $Previous = (Resolve-Path -LiteralPath $Previous).Path }
if ($Previous -or $Mode -eq 'Package') { $Binary = (Resolve-Path -LiteralPath $Binary).Path }
$csc = "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$test = $Mode -eq 'Test'
$work = if ($test) { Join-Path ([IO.Path]::GetTempPath()) ('uit-25-' + [guid]::NewGuid()) } else { Join-Path $PSScriptRoot '..\private\phase25' }
[void][IO.Directory]::CreateDirectory($work)
$parameters = New-Object System.Security.Cryptography.CspParameters(24)
if ($test) {
    $parameters.Flags = [Security.Cryptography.CspProviderFlags]::CreateEphemeralKey
} else {
    $parameters.KeyContainerName = 'UITStudyHub-Desktop-Release-25'
    $parameters.Flags = [Security.Cryptography.CspProviderFlags]::UseNonExportableKey
}
$rsa = [Security.Cryptography.RSACryptoServiceProvider]::new(3072,$parameters)
function Build-Program([string]$Source,[string]$Output) {
    [string[]]$options = if ($test) { @('/define:FIXTURE','/target:exe') } else { @('/target:winexe') }
    & $csc /nologo /codepage:65001 /optimize+ /platform:x64 @options "/out:$Output" $Source
    if ($LASTEXITCODE) { throw "Compiler failed: $Output" }
}
function Write-Payload([string]$Source,[string]$Destination) {
    $image = [IO.File]::ReadAllBytes($Source)
    $pe = [BitConverter]::ToInt32($image,60)
    if (!$test -and ([BitConverter]::ToUInt16($image, $pe+92) -ne 2 -or [BitConverter]::ToUInt16($image,$pe+4) -ne 34404)) { throw 'Expected x64 GUI binary' }
    $sig = $rsa.SignData($image, 'SHA256')
    if (!$rsa.VerifyData($image, 'SHA256', $sig)) { throw 'Signature check failed' }
    $handle = [IO.File]::Create($Destination)
    try { $handle.Write($sig,0,$sig.Length); $handle.Write($image,0,$image.Length) } finally { $handle.Dispose() }
}
function Get-VaultFingerprint {
    $files = Get-ChildItem -LiteralPath $vaultRoot -File -Recurse | Sort-Object FullName
    return (($files | ForEach-Object { $_.FullName + '=' + (Get-FileHash -LiteralPath $_.FullName).Hash }) -join '|')
}
function Invoke-Fixture([string]$Action,[string]$Expected,[bool]$Reject = $false) {
    $runner = if ($Action -eq '--install') { $launcher } else { Join-Path $installed 'UITStudyHub-Setup.exe' }
    & $runner $Action
    if (($LASTEXITCODE -ne 0) -ne $Reject) { throw "Unexpected result $LASTEXITCODE for $Action" }
    $version = [IO.File]::ReadAllLines((Join-Path $installed 'versions.txt'))[0]
    if ($version -ne $Expected) { throw "Expected $Expected, got $version" }
    if ((Get-VaultFingerprint) -ne $vaultHash) { throw 'Vault changed' }
    Write-Output "PASS $Action v$version rejection=$Reject"
}
function Build-Example([string]$Version) {
    $file = Join-Path $work "test-$Version.cs"
    [IO.File]::WriteAllText($file, ('using System.Reflection; [assembly: AssemblyProduct("UITStudyHub")][assembly: AssemblyInformationalVersion("' + $Version + '")] class Demo { static void Main(){ } }'))
    Build-Program $file "$file.exe"
    [IO.File]::AppendAllText("$file.exe",('0' * 2048))
    return "$file.exe"
}
try {
    $source = Join-Path $work 'launcher.cs'
    $public = $rsa.ToXmlString($false)
    [IO.File]::WriteAllText($source, [IO.File]::ReadAllText("$PSScriptRoot\release25.cs").Replace('__KEY__',$public))
    $launcher = Join-Path $work 'UITStudyHub-Setup.exe'
    $payload = Join-Path $work 'UITStudyHub.uitupdate'
    Build-Program $source $launcher
    if (!$test) {
        $info = [Diagnostics.FileVersionInfo]::GetVersionInfo($Binary)
        $version = $info.ProductVersion
        $config = Get-Content "$PSScriptRoot\..\src-tauri\tauri.conf.json" -Raw | ConvertFrom-Json
        if ($info.ProductName -ne 'UITStudyHub' -or $version -notmatch '^\d+\.\d+\.\d+$' -or $version -ne $config.version) { throw 'Build the matching UITStudyHub release first' }
        Write-Payload $Binary $payload
        $zip = Join-Path $work "UITStudyHub-$version-win-x64.zip"
        Compress-Archive -LiteralPath @($launcher,$payload) -DestinationPath $zip -Force
        Get-FileHash -LiteralPath $zip,$payload
        return
    }
    if ($Previous) {
        $v1 = [Diagnostics.FileVersionInfo]::GetVersionInfo($Previous).ProductVersion
        $v2 = [Diagnostics.FileVersionInfo]::GetVersionInfo($Binary).ProductVersion
        if ([version]$v2 -le [version]$v1) { throw 'Expected two different releases' }
    } else {
        $v1 = '0.17.0'
        $v2 = '0.25.0'
        $Previous = Build-Example $v1
        $Binary = Build-Example $v2
    }
    $installed = Join-Path $work 'installed'
    $channel = Join-Path $installed 'Updates\UITStudyHub.uitupdate'
    $vault = Join-Path $work 'Study Vault\notes.md'
    [void][IO.Directory]::CreateDirectory((Split-Path $vault))
    [void][IO.Directory]::CreateDirectory((Join-Path $work 'Desktop'))
    [IO.File]::WriteAllText($vault, 'Only a learning fixture')
    $vaultRoot = Split-Path $vault
    if ($FixtureVault) {
        if (!(Test-Path -LiteralPath (Join-Path $FixtureVault 'study.db') -PathType Leaf)) { throw 'Expected synthetic study.db fixture' }
        if ((Get-Item -LiteralPath $FixtureVault).LinkType -or (Get-ChildItem -LiteralPath $FixtureVault -Recurse -Force | Where-Object LinkType)) { throw 'Fixture must not include links' }
        Copy-Item -LiteralPath $FixtureVault -Destination (Join-Path $vaultRoot 'Data') -Recurse
    }
    $vaultHash = Get-VaultFingerprint
    Write-Output ("Vault fixture: {0} files" -f (Get-ChildItem -LiteralPath $vaultRoot -File -Recurse).Count)
    Write-Payload $Previous $payload
    Invoke-Fixture '--install' $v1
    $shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $work 'Desktop\UITStudyHub - Release.lnk'))
    if ($shortcut.TargetPath -ne (Join-Path $installed 'UITStudyHub-Setup.exe')) { throw 'Shortcut mismatch' }
    Write-Payload $Binary $channel
    $bad = [IO.File]::ReadAllBytes($channel)
    $bad[0] = $bad[0] -bxor 1
    [IO.File]::WriteAllBytes($channel,$bad)
    Invoke-Fixture '--run' $v1 $true
    Write-Payload $Binary $channel
    Invoke-Fixture '--run' $v2
    $actual = Join-Path $installed "v$v2\UITStudyHub.exe"
    [IO.File]::WriteAllText($actual,'broken image')
    Invoke-Fixture '--run' $v2
    if ((Get-FileHash -LiteralPath $actual).Hash -ne (Get-FileHash -LiteralPath $Binary).Hash) { throw 'Repair failed' }
    Invoke-Fixture '--rollback' $v1
    Invoke-Fixture '--run' $v1
    Invoke-Fixture '--rollback' $v2
    Invoke-Fixture '--install' $v2 $true
    [IO.File]::WriteAllBytes((Join-Path $installed "v$v2\UITStudyHub.uitupdate"),$bad)
    Invoke-Fixture '--run' $v1
    Write-Output 'PASS shortcut, signature rejection, upgrade, repair, rollback, replay prevention, recovery, vault retention'
} finally {
    $rsa.Dispose()
    if ($test -and (Split-Path $work -Leaf) -match '^uit-25-[0-9a-f-]{36}$' -and [IO.Path]::GetFullPath((Split-Path $work)) -eq [IO.Path]::GetTempPath().TrimEnd('\')) {
        Remove-Item -LiteralPath $work -Recurse -Force
    }
}
