$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$artifactDir = "C:\Users\LENOVO\.gemini\antigravity\brain\5f24e96b-b138-40b3-af0e-4185911c7a5d"
$tempDir = [System.IO.Path]::GetTempPath()

$shots = @(
    @{
        name = "screenshot_reserve1_create_review.png"
        url = "http://localhost:3000/?mode=reserve"
        width = 1200
        height = 820
    },
    @{
        name = "screenshot_reserve2_awaiting_pharmacy.png"
        url = "http://localhost:3000/?mode=reserve&status=REQUESTED"
        width = 1200
        height = 820
    },
    @{
        name = "screenshot_reserve3_confirmed_countdown.png"
        url = "http://localhost:3000/?mode=reserve&status=CONFIRMED"
        width = 1200
        height = 860
    },
    @{
        name = "screenshot_reserve4_qr_pickup_screen.png"
        url = "http://localhost:3000/?mode=reserve&status=READY_FOR_PICKUP"
        width = 1200
        height = 920
    },
    @{
        name = "screenshot_reserve5_dispensed_completed.png"
        url = "http://localhost:3000/?mode=reserve&status=DISPENSED"
        width = 1200
        height = 820
    },
    @{
        name = "screenshot_reserve6_rejected_empathetic.png"
        url = "http://localhost:3000/?mode=reserve&status=REJECTED"
        width = 1200
        height = 820
    },
    @{
        name = "screenshot_reserve7_expired_stock_release.png"
        url = "http://localhost:3000/?mode=reserve&status=EXPIRED"
        width = 1200
        height = 820
    }
)

foreach ($s in $shots) {
    $tempFile = Join-Path $tempDir $s.name
    $destFile = Join-Path $artifactDir $s.name
    $argList = @(
        "--headless=new",
        "--no-sandbox",
        "--hide-scrollbars",
        "--disable-gpu",
        "--window-size=$($s.width),$($s.height)",
        "--virtual-time-budget=2000",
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

Write-Host "All reservation walkthrough screenshots captured successfully!"
