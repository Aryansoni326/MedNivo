$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$artDir = 'C:\Users\LENOVO\.gemini\antigravity\brain\5f24e96b-b138-40b3-af0e-4185911c7a5d'
$temp = 'C:\Users\LENOVO\AppData\Local\Temp'

$screens = @(
  @{ name='screenshot_module2_3pane.png'; url='http://localhost:3000/?mode=search' },
  @{ name='screenshot_module2_detail.png'; url='http://localhost:3000/?mode=search&detail=med_001' },
  @{ name='screenshot_module2_compare.png'; url='http://localhost:3000/?mode=search&compare=med_001,med_002,med_003' },
  @{ name='screenshot_module2_compare_diff_strength.png'; url='http://localhost:3000/?mode=search&compare=med_009,med_011' }
)

foreach ($s in $screens) {
  $tmpFile = Join-Path $temp $s.name
  $destFile = Join-Path $artDir $s.name
  & $chrome --headless=new --no-sandbox --screenshot=$tmpFile --window-size=1280,960 --virtual-time-budget=2000 $s.url 2>&1 | Out-Null
  if (Test-Path $tmpFile) {
    Copy-Item $tmpFile $destFile -Force
    Write-Host ('Captured: ' + $s.name)
  } else {
    Write-Host ('Failed: ' + $s.name)
  }
}
