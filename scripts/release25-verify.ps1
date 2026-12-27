# Offline continuity check. Never execute a launcher or extract untrusted paths.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$TrustedZip,
    [Parameter(Mandatory)][ValidatePattern('^[0-9a-fA-F]{64}$')][string]$TrustedSHA256,
    [string]$Candidate,
    [string]$Binary
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
if (!$Binary) { $Binary = Join-Path $PSScriptRoot '..\src-tauri\target\release\uitstudyhub.exe' }
$Binary = (Resolve-Path -LiteralPath $Binary).Path
$v = [Diagnostics.FileVersionInfo]::GetVersionInfo($Binary)
if ($v.ProductName -ne 'UITStudyHub' -or $v.ProductVersion -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid target binary' }
if (!$Candidate) { $Candidate = Join-Path $PSScriptRoot ("..\private\phase25\UITStudyHub-" + $v.ProductVersion + "-win-x64.zip") }
function Read-ReleaseEntry($Archive,[string]$Name,[long]$Limit) {
    $item = $Archive.GetEntry($Name)
    if (!$item -or $item.Length -le 0 -or $item.Length -gt $Limit) { throw "Bad entry: $Name" }
    $reader = [IO.BinaryReader]::new($item.Open())
    try {
        $data = $reader.ReadBytes([int]$item.Length)
        if ($data.Length -ne $item.Length -or $reader.BaseStream.ReadByte() -ne -1) { throw 'Length mismatch' }
        return ,$data
    } finally { $reader.Dispose() }
}
function Read-Release([string]$Path,[string]$ExpectedHash) {
    $stream = [IO.File]::OpenRead((Resolve-Path -LiteralPath $Path).Path)
    $hash = [Security.Cryptography.SHA256]::Create()
    try {
        $actual = [BitConverter]::ToString($hash.ComputeHash($stream)).Replace('-','')
        if ($ExpectedHash -and $actual -ne $ExpectedHash) { throw 'Trusted ZIP hash mismatch' }
        $stream.Position = 0
        $zip = [IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Read,$true)
        try {
            if ($zip.Entries.Count -ne 2) { throw 'Unexpected ZIP contents' }
            $exe = Read-ReleaseEntry $zip 'UITStudyHub-Setup.exe' 4MB
            $keys = [regex]::Matches(([Text.Encoding]::Unicode.GetString($exe) + [char]0 + [Text.Encoding]::Unicode.GetString($exe,1,$exe.Length-1)),'<RSAKeyValue><Modulus>[A-Za-z0-9+/=]+</Modulus><Exponent>[A-Za-z0-9+/=]+</Exponent></RSAKeyValue>')
            if ($keys.Count -lt 1 -or @($keys | Where-Object { $_.Value -cne $keys[0].Value }).Count -gt 0) { throw 'Expected one embedded public key' }
            return @{Key=$keys[0].Value; Payload=(Read-ReleaseEntry $zip 'UITStudyHub.uitupdate' 256MB); Hash=$actual}
        } finally { $zip.Dispose() }
    } finally { $stream.Dispose(); $hash.Dispose() }
}
$source = Read-Release $TrustedZip $TrustedSHA256
$target = Read-Release $Candidate ''
if ($source.Key -cne $target.Key) { throw 'Launcher key changed' }
$rsa = [Security.Cryptography.RSACryptoServiceProvider]::new()
$rsa.PersistKeyInCsp = $false
try {
    $rsa.FromXmlString($source.Key)
    if (!$rsa.PublicOnly -or $rsa.KeySize -ne 3072) { throw 'Unexpected verification key' }
    foreach ($item in @($source,$target)) {
        $n = [int]($rsa.KeySize/8)
        $sig = [byte[]]::new($n)
        $image = [byte[]]::new($item.Payload.Length-$n)
        [Buffer]::BlockCopy($item.Payload,0,$sig,0,$n)
        [Buffer]::BlockCopy($item.Payload,$n,$image,0,$image.Length)
        if (!$rsa.VerifyData($image,'SHA256',$sig)) { throw 'Invalid signed payload' }
    }
    if (![Linq.Enumerable]::SequenceEqual($image,[IO.File]::ReadAllBytes($Binary))) { throw 'Different executable' }
    Write-Output ("PASS signed update to " + $v.ProductVersion + " ZIP SHA256 " + $target.Hash)
} finally { $rsa.Dispose() }