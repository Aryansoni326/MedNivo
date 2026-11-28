$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$artDir = 'C:\Users\LENOVO\.gemini\antigravity\brain\5f24e96b-b138-40b3-af0e-4185911c7a5d'
$temp = 'C:\Users\LENOVO\AppData\Local\Temp'

$screens = @(
  @{ name='screenshot_1_splash.png'; url='http://localhost:3000/?step=0' },
  @{ name='screenshot_2_welcome.png'; url='http://localhost:3000/?step=1' },
  @{ name='screenshot_3_language_gujarati.png'; url='http://localhost:3000/?step=2&lang=gu' },
  @{ name='screenshot_4_login.png'; url='http://localhost:3000/?step=3' },
  @{ name='screenshot_5_otp.png'; url='http://localhost:3000/?step=4' },
  @{ name='screenshot_6_location_map.png'; url='http://localhost:3000/?step=7' },
  @{ name='screenshot_7_consent_dpdp.png'; url='http://localhost:3000/?step=8' },
  @{ name='screenshot_8_home_discover.png'; url='http://localhost:3000/?step=10' },
  @{ name='screenshot_9_desktop_split_view.png'; url='http://localhost:3000/?step=7&view=desktop' }
)

foreach ($s in $screens) {
  $tmpFile = Join-Path $temp $s.name
  $destFile = Join-Path $artDir $s.name
  & $chrome --headless=new --no-sandbox --screenshot=$tmpFile --window-size=1200,920 --virtual-time-budget=2000 $s.url 2>&1 | Out-Null
  if (Test-Path $tmpFile) {
    Copy-Item $tmpFile $destFile -Force
    Write-Host ('Captured: ' + $s.name)
  } else {
    Write-Host ('Failed: ' + $s.name)
  }
}
