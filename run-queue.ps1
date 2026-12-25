$ErrorActionPreference = "Continue"
chcp 65001 | Out-Null
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = $utf8NoBom
$OutputEncoding = $utf8NoBom

if (-not (Get-Command claude -ErrorAction SilentlyContinue)) {
    Write-Host "Khong tim thay lenh 'claude' trong PATH." -ForegroundColor Red
    exit 1
}

$PromptDir = "prompts"
$DoneDir   = "prompts\done"
$LogDir    = "prompts\logs"
New-Item -ItemType Directory -Force -Path $DoneDir, $LogDir | Out-Null

$branch = "feat/labs-v2"
git checkout $branch 2>$null
if ($LASTEXITCODE -ne 0) {
    git checkout -b $branch
}

$files = Get-ChildItem -Path $PromptDir -Filter "*.md" -File | Sort-Object Name
if ($files.Count -eq 0) {
    Write-Host "Khong co file .md nao trong prompts/." -ForegroundColor Yellow
    exit 0
}

foreach ($file in $files) {
    $name = $file.BaseName
    $logFile = Join-Path $LogDir "$name.log"
    Write-Host "`n=== [$(Get-Date -Format 'HH:mm:ss')] Bat dau: $name ===" -ForegroundColor Cyan

    $success = $false
    for ($attempt = 1; $attempt -le 2; $attempt++) {
        Get-Content -Raw -Encoding UTF8 $file.FullName |
            claude -p --model sonnet --dangerously-skip-permissions 2>&1 |
            Tee-Object -FilePath $logFile -Append

        if ($LASTEXITCODE -eq 0) {
            $success = $true
            break
        }
        Write-Host "Loi (lan $attempt) voi $name. Doi 60s roi thu lai..." -ForegroundColor Yellow
        Start-Sleep -Seconds 60
    }

    if (-not $success) {
        Write-Host "DUNG HANG DOI tai $name. Xem log: $logFile" -ForegroundColor Red
        [console]::beep(500, 500)
        exit 1
    }

    Write-Host "Dang kiem tra npm run build..." -ForegroundColor DarkCyan
    npm run build 2>&1 | Tee-Object -FilePath $logFile -Append
    if ($LASTEXITCODE -ne 0) {
        Write-Host "BUILD LOI sau $name. Xem log: $logFile" -ForegroundColor Red
        [console]::beep(500, 500)
        exit 1
    }

    $pending = git status --porcelain -- ':!prompts' ':!run-queue.ps1'
    if ($pending) {
        git add -A -- ':!prompts' ':!run-queue.ps1'
        git commit -m "chore(labs): complete $name"
        Move-Item -Path $file.FullName -Destination (Join-Path $DoneDir $file.Name) -Force
        Write-Host "=== HOAN THANH: $name ===" -ForegroundColor Green
    } else {
        Write-Host "CANH BAO: $name chay xong nhung khong thay file code moi. Xem log: $logFile" -ForegroundColor Yellow
    }

    Write-Host "Nghi 45s truoc khi sang prompt tiep theo..." -ForegroundColor DarkGray
    Start-Sleep -Seconds 45
}

Write-Host "`nTAT CA PROMPT DA XU LY XONG! Kiem tra tren nhanh $branch roi moi merge vao main." -ForegroundColor Green
[console]::beep(900, 300)
[console]::beep(1100, 300)