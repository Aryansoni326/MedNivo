$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$artifactDir = "C:\Users\LENOVO\.gemini\antigravity\brain\5f24e96b-b138-40b3-af0e-4185911c7a5d"
$tempDir = [System.IO.Path]::GetTempPath()

$shots = @(
    @{
        name = "screenshot_state1_live_synced.png"
        url = "http://localhost:3000/?mode=pharmacies&tier=LIVE_SYNCED&city=Ahmedabad"
        width = 1280
        height = 800
    },
    @{
        name = "screenshot_state2_recently_confirmed.png"
        url = "http://localhost:3000/?mode=pharmacies&tier=RECENTLY_CONFIRMED&city=Ahmedabad"
        width = 1280
        height = 800
    },
    @{
        name = "screenshot_state3_confirmation_required.png"
        url = "http://localhost:3000/?mode=pharmacies&tier=CONFIRMATION_REQUIRED&city=Ahmedabad"
        width = 1280
        height = 800
    },
    @{
        name = "screenshot_state4_out_of_stock.png"
        url = "http://localhost:3000/?mode=pharmacies&tier=OUT_OF_STOCK&city=Ahmedabad"
        width = 1280
        height = 800
    },
    @{
        name = "screenshot_state5_unknown.png"
        url = "http://localhost:3000/?mode=pharmacies&tier=UNKNOWN&city=Ahmedabad"
        width = 1280
        height = 800
    },
    @{
        name = "screenshot_module5_split_map.png"
        url = "http://localhost:3000/?mode=pharmacies&city=Ahmedabad"
        width = 1440
        height = 850
    },
    @{
        name = "screenshot_module5_detail_modal.png"
        url = "http://localhost:3000/?mode=pharmacies&detail=branch_01"
        width = 1280
        height = 800
    },
    @{
        name = "screenshot_module5_comparison.png"
        url = "http://localhost:3000/?mode=pharmacies&compare=branch_01,branch_02,branch_03"
        width = 1280
        height = 820
    },
    @{
        name = "screenshot_module5_mobile_bottomsheet.png"
        url = "http://localhost:3000/?mode=pharmacies&city=Ahmedabad"
        width = 390
        height = 844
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

Write-Host "All screenshots captured successfully!"
