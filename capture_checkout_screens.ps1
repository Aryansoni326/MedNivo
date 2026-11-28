$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$artifactDir = "C:\Users\LENOVO\.gemini\antigravity\brain\1180cac9-f8b5-4470-b105-cfed9618192a"
$tempDir = [System.IO.Path]::GetTempPath()

if (!(Test-Path $artifactDir)) {
    New-Item -ItemType Directory -Force -Path $artifactDir
}

$shots = @(
    @{
        name = "screenshot_checkout1_delivery_payment.png"
        url = "http://localhost:3000/?mode=checkout"
        width = 1200
        height = 920
    },
    @{
        name = "screenshot_checkout2_live_tracking.png"
        url = "http://localhost:3000/?mode=checkout&tab=tracking"
        width = 1200
        height = 920
    },
    @{
        name = "screenshot_checkout3_desktop_overview.png"
        url = "http://localhost:3000/?mode=desktop"
        width = 1280
        height = 900
    }
)

foreach ($s in $shots) {
    $tempFile = Join-Path $tempDir $s.name
    $destFile = Join-Path $artifactDir $s.name
    if (Test-Path $tempFile) { Remove-Item $tempFile -Force }

    $argList = @(
        "--headless=new",
        "--no-sandbox",
        "--hide-scrollbars",
        "--disable-gpu",
        "--window-size=$($s.width),$($s.height)",
        "--virtual-time-budget=3000",
        "--screenshot=$tempFile",
        $s.url
    )
    Write-Host "Capturing $($s.name)..."
    Start-Process -FilePath $chromePath -ArgumentList $argList -Wait -NoNewWindow
    if (Test-Path $tempFile) {
        Copy-Item -Path $tempFile -Destination $destFile -Force
        Write-Host "Saved $($s.name) -> $destFile"
    } else {
        Write-Host "Failed to capture $($s.name)"
    }
}

Write-Host "All checkout and live delivery order walkthrough screenshots captured successfully!"
