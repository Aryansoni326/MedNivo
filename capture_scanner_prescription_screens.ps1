$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$artifactDir = "C:\Users\LENOVO\.gemini\antigravity\brain\1180cac9-f8b5-4470-b105-cfed9618192a"
$tempDir = [System.IO.Path]::GetTempPath()

if (!(Test-Path $artifactDir)) {
    New-Item -ItemType Directory -Force -Path $artifactDir
}

$shots = @(
    @{
        name = "screenshot_scanner1_viewfinder.png"
        url = "http://localhost:3000/?mode=scanner"
        width = 1200
        height = 840
    },
    @{
        name = "screenshot_prescription1_side_by_side.png"
        url = "http://localhost:3000/?mode=prescription&step=review"
        width = 1200
        height = 860
    },
    @{
        name = "screenshot_prescription2_capture.png"
        url = "http://localhost:3000/?mode=prescription&step=capture"
        width = 1200
        height = 840
    },
    @{
        name = "screenshot_prescription3_fulfilment.png"
        url = "http://localhost:3000/?mode=prescription&step=fulfilment"
        width = 1200
        height = 860
    },
    @{
        name = "screenshot_desktop_scanner.png"
        url = "http://localhost:3000/?mode=desktop"
        width = 1280
        height = 880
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

Write-Host "All scanner & prescription walkthrough screenshots captured successfully!"
