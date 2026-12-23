<#
.SYNOPSIS
    Installs TextLayr Studio CEP Plugin for Adobe Premiere Pro on Windows.
#>
$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PluginSrc = Join-Path $ScriptDir "plugin"
$CepDest = Join-Path $env:APPDATA "Adobe\CEP\extensions\com.textlayr.premiere"

if (-not (Test-Path $PluginSrc)) {
    throw "Plugin source folder not found at $PluginSrc"
}

Write-Host "Enabling Adobe CEP PlayerDebugMode for CSXS.11 & CSXS.12..." -ForegroundColor Cyan
foreach ($ver in @("11", "12")) {
    $regPath = "HKCU:\Software\Adobe\CSXS.$ver"
    if (-not (Test-Path $regPath)) {
        New-Item -Path $regPath -Force | Out-Null
    }
    New-ItemProperty -Path $regPath -Name "PlayerDebugMode" -Value "1" -PropertyType String -Force | Out-Null
}

Write-Host "Installing plugin to $CepDest..." -ForegroundColor Cyan
if (Test-Path $CepDest) {
    Remove-Item -Path $CepDest -Recurse -Force
}
New-Item -Path (Split-Path -Parent $CepDest) -ItemType Directory -Force | Out-Null
Copy-Item -Path $PluginSrc -Destination $CepDest -Recurse -Force

Write-Host "`nDone! Restart Adobe Premiere Pro and open:" -ForegroundColor Green
Write-Host "  Window -> Extensions -> TextLayr Studio" -ForegroundColor White
