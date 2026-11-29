try {
  $r = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/me' -UseBasicParsing -TimeoutSec 5
  Write-Output $r.StatusCode
  Write-Output $r.Content
} catch {
  Write-Output ("ERR: " + $_.Exception.Message)
}
