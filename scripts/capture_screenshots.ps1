$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$artifactDir = "C:\Users\LENOVO\.gemini\antigravity\brain\5f24e96b-b138-40b3-af0e-4185911c7a5d"

$urls = @(
    @{ url = "http://localhost:3000/?mode=notifications"; file = "screenshot_retention1_notifications.png" },
    @{ url = "http://localhost:3000/?mode=privacy"; file = "screenshot_retention2_privacy_center.png" },
    @{ url = "http://localhost:3000/?mode=profile"; file = "screenshot_retention3_profile_caregiver.png" },
    @{ url = "http://localhost:3000/?mode=orders"; file = "screenshot_retention4_order_history.png" },
    @{ url = "http://localhost:3000/?mode=help"; file = "screenshot_retention5_help_center.png" }
)

foreach ($item in $urls) {
    $outFile = Join-Path $artifactDir $item.file
    Write-Host "Capturing $($item.file)..."
    & $chrome --headless=new --disable-gpu --virtual-time-budget=3000 --window-size=1200,850 "--screenshot=$outFile" $item.url
    Start-Sleep -Milliseconds 800
    if (Test-Path $outFile) {
        Write-Host "Saved: $outFile"
    } else {
        Write-Host "Failed: $outFile"
    }
}
