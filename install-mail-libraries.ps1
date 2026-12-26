$ErrorActionPreference = 'Stop'
# Run from EventAssistAI, as an ordinary user. No administrator access needed.
if (-not (Test-Path '.\WebServer.java')) { throw 'Run from the main EventAssistAI folder.' }
New-Item -ItemType Directory -Force -Path '.\lib' | Out-Null
$base = 'https://repo.maven.apache.org/maven2'
$dependencies = @(
    @{ Path='org/eclipse/angus/jakarta.mail/2.0.5/jakarta.mail-2.0.5.jar'; Name='jakarta.mail-2.0.5.jar' },
    @{ Path='jakarta/activation/jakarta.activation-api/2.1.4/jakarta.activation-api-2.1.4.jar'; Name='jakarta.activation-api-2.1.4.jar' },
    @{ Path='org/eclipse/angus/angus-activation/2.0.3/angus-activation-2.0.3.jar'; Name='angus-activation-2.0.3.jar' }
)
foreach ($d in $dependencies) {
    $destination = Join-Path '.\lib' $d.Name
    $temporary = "$destination.download"
    try {
        Invoke-WebRequest -Uri "$base/$($d.Path)" -OutFile $temporary -UseBasicParsing
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $zip = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path $temporary).Path)
        try { if ($zip.Entries.Count -eq 0) { throw 'Empty JAR download.' } }
        finally { $zip.Dispose() }
        Move-Item -Force $temporary $destination
        Write-Host "Installed $($d.Name)"
    } finally {
        if (Test-Path $temporary) { Remove-Item $temporary }
    }
}
Write-Host 'Mail libraries installed. Keep MySQL Connector/J in lib.'
