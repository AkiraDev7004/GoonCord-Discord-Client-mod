# Starts the built app and checks through the DevTools protocol that Discord and Vencord loaded.
# Results are written as workflow annotations.
param([Parameter(Mandatory)][string]$Exe, [Parameter(Mandatory)][string]$Name, [int]$Port = 9222)
$ErrorActionPreference = "Stop"

$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = "--remote-debugging-port=$Port"
$app = Start-Process $Exe -PassThru

function Invoke-Page($wsUrl, $expression) {
    $ws = [System.Net.WebSockets.ClientWebSocket]::new()
    $none = [Threading.CancellationToken]::None
    $ws.ConnectAsync([Uri]$wsUrl, $none).Wait()
    $request = @{ id = 1; method = "Runtime.evaluate"; params = @{ expression = $expression; returnByValue = $true } } | ConvertTo-Json -Depth 4
    $bytes = [Text.Encoding]::UTF8.GetBytes($request)
    $ws.SendAsync([ArraySegment[byte]]::new($bytes), "Text", $true, $none).Wait()
    $buffer = [byte[]]::new(65536)
    $text = ""
    do {
        $result = $ws.ReceiveAsync([ArraySegment[byte]]::new($buffer), $none).Result
        $text += [Text.Encoding]::UTF8.GetString($buffer, 0, $result.Count)
    } until ($result.EndOfMessage)
    $ws.Dispose()
    return ($text | ConvertFrom-Json).result.result.value
}

$expression = "JSON.stringify({url: location.href, vencord: !!window.Vencord, plugins: Object.keys(window.Vencord?.Plugins?.plugins ?? {}).length, react: !!window.Vencord?.Webpack?.Common?.React?.createElement})"
$state = $null
$last = "no discord page seen"
foreach ($i in 1..90) {
    Start-Sleep -Seconds 2
    try {
        # parentheses: PowerShell 7 would otherwise pipe the whole JSON array as one object
        $targets = (Invoke-RestMethod "http://127.0.0.1:$Port/json")
        $page = $targets | Where-Object { $_.type -eq "page" -and $_.url -match "discord\.com" } | Select-Object -First 1
        if (-not $page) { $last = "pages: " + ($targets.url -join ", "); continue }
        $state = Invoke-Page $page.webSocketDebuggerUrl $expression | ConvertFrom-Json
        if ($state.vencord -and $state.react) { break }
    } catch { $last = "$_" -replace "\s+", " " }
}

Start-Sleep -Seconds 10
$memory = (Get-Process gooncord-rust*, msedgewebview2 -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum / 1MB
Write-Host "::notice title=$Name page::$($state | ConvertTo-Json -Compress)"
if (-not $state) { Write-Host "::notice title=$Name debug::app running: $(-not $app.HasExited); $last" }
Write-Host ("::notice title=$Name memory::{0:N0} MB private, login page" -f $memory)

Stop-Process -Id $app.Id -Force
Get-Process msedgewebview2 -ErrorAction SilentlyContinue | Stop-Process -Force
if (-not ($state.vencord -and $state.react)) {
    Write-Host "::error title=$Name::Vencord did not finish loading"
    exit 1
}
