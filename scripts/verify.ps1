param(
  [string]$ApiUrl = "http://localhost:5000"
)

$ErrorActionPreference = "Continue"
$RootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Set-Location $RootDir

$Stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMdd-HHmmss")
$OutDir = "docs/verification"
$OutFile = "$OutDir/run-$Stamp.txt"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function Invoke-ApiCheck {
  param(
    [string]$Method,
    [string]$Url,
    [string]$Body = "",
    [hashtable]$Headers = @{}
  )
  try {
    $params = @{
      Method = $Method
      Uri = $Url
      Headers = $Headers
      UseBasicParsing = $true
    }
    if ($Body -ne "") {
      $params.ContentType = "application/json"
      $params.Body = $Body
    }
    $res = Invoke-WebRequest @params
    return @{ Status = [int]$res.StatusCode; Body = $res.Content }
  } catch {
    $resp = $_.Exception.Response
    if ($resp) {
      $stream = $resp.GetResponseStream()
      if ($stream.CanSeek) { $stream.Position = 0 }
      $reader = New-Object System.IO.StreamReader($stream)
      $text = $reader.ReadToEnd()
      if ([string]::IsNullOrEmpty($text) -and $_.ErrorDetails -and $_.ErrorDetails.Message) {
        $text = $_.ErrorDetails.Message
      }
      return @{ Status = [int]$resp.StatusCode; Body = $text }
    }
    return @{ Status = "ERROR"; Body = $_.Exception.Message }
  }
}

$lines = New-Object System.Collections.Generic.List[string]
function Log($msg) {
  Write-Host $msg
  $lines.Add($msg)
}

Log "=========================================="
Log "SpendWise Candidate Verification Run"
Log "Timestamp (UTC): $((Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))"
Log "Commit: $(git rev-parse HEAD)"
Log "API URL: $ApiUrl"
Log "=========================================="
Log ""

Log "--- 1. Checkpoint 1: Auth Flow ---"
$TestEmail = "verify-$Stamp@example.com"

Log "[1a] POST /api/auth/register (expect 201)"
$reg = Invoke-ApiCheck -Method "POST" -Url "$ApiUrl/api/auth/register" -Body "{`"name`":`"Verify User`",`"email`":`"$TestEmail`",`"password`":`"Password123!`"}"
$regLogBody = $reg.Body -replace '"token":"[^"]+"', '"token":"<REDACTED_JWT>"'
Log "HTTP $($reg.Status): $regLogBody"
Log ""

Log "[1b] POST /api/auth/login valid (expect 200)"
$login = Invoke-ApiCheck -Method "POST" -Url "$ApiUrl/api/auth/login" -Body "{`"email`":`"$TestEmail`",`"password`":`"Password123!`"}"
$loginLogBody = $login.Body -replace '"token":"[^"]+"', '"token":"<REDACTED_JWT>"'
Log "HTTP $($login.Status): $loginLogBody"
$token = ""
try {
  $token = ($login.Body | ConvertFrom-Json).token
} catch {}
Log ""

Log "[1c] POST /api/auth/login wrong password (expect 401)"
$badLogin = Invoke-ApiCheck -Method "POST" -Url "$ApiUrl/api/auth/login" -Body "{`"email`":`"$TestEmail`",`"password`":`"wrong`"}"
Log "HTTP $($badLogin.Status): $($badLogin.Body)"
Log ""

Log "[1d] GET /api/auth/me with token (expect 200)"
$meAuth = Invoke-ApiCheck -Method "GET" -Url "$ApiUrl/api/auth/me" -Headers @{ Authorization = "Bearer $token" }
Log "HTTP $($meAuth.Status): $($meAuth.Body)"
Log ""

Log "[1e] GET /api/auth/me without token (expect 401)"
$meNoAuth = Invoke-ApiCheck -Method "GET" -Url "$ApiUrl/api/auth/me"
Log "HTTP $($meNoAuth.Status): $($meNoAuth.Body)"
Log ""

Log "--- 2. Checkpoint 2: Expense References (Select-String) ---"
$files = Get-ChildItem -Path "server/src", "server/tests" -Recurse -Filter "*.js"
Log "[2a] Matches for 'Expense':"
($files | Select-String -Pattern "Expense" | ForEach-Object { "$($_.Path):$($_.LineNumber): $($_.Line.Trim())" }) | ForEach-Object { Log $_ }
Log "[2b] Matches for 'paymentMethod':"
($files | Select-String -Pattern "paymentMethod" | ForEach-Object { "$($_.Path):$($_.LineNumber): $($_.Line.Trim())" }) | ForEach-Object { Log $_ }
Log ""

Log "--- 3. Git History (git log --oneline) ---"
(git log --oneline) | ForEach-Object { Log $_ }
Log ""

Log "--- 4. Server Tests, Lint, and Format Check ---"
Push-Location server
(npm test 2>&1) | ForEach-Object { Log $_ }
(npm run lint 2>&1) | ForEach-Object { Log $_ }
(npm run format:check 2>&1) | ForEach-Object { Log $_ }
Pop-Location
Log ""

Log "--- 5. Client Tests, Lint, and Format Check ---"
Push-Location client
(npm test 2>&1) | ForEach-Object { Log $_ }
(npm run lint 2>&1) | ForEach-Object { Log $_ }
(npm run format:check 2>&1) | ForEach-Object { Log $_ }
Pop-Location
Log ""

Log "=========================================="
Log "Completed at (UTC): $((Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ'))"
Log "=========================================="

$lines | Set-Content -Path $OutFile -Encoding UTF8
Write-Host "Saved verification output to $OutFile"
