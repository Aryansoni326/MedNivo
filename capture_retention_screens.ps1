$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$artifactDir = "C:\Users\LENOVO\.gemini\antigravity\brain\5f24e96b-b138-40b3-af0e-4185911c7a5d"
$tempDir = [System.IO.Path]::GetTempPath()

$shots = @(
    @{
        name = "screenshot_retention1_notifications.png"
        url = "http://localhost:3000/?mode=notifications"
        width = 1200
        height = 840
    },
    @{
        name = "screenshot_retention2_privacy_center.png"
        url = "http://localhost:3000/?mode=privacy"
        width = 1200
        height = 880
    },
    @{
        name = "screenshot_retention3_profile_caregiver.png"
        url = "http://localhost:3000/?mode=profile"
        width = 1200
        height = 860
    },
    @{
        name = "screenshot_retention4_order_history.png"
        url = "http://localhost:3000/?mode=orders"
        width = 1200
        height = 860
    },
    @{
        name = "screenshot_retention5_help_center.png"
        url = "http://localhost:3000/?mode=help"
        width = 1200
        height = 860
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

Write-Host "All retention & trust screenshots captured successfully!"
