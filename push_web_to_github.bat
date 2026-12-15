@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"
set "REPO_URL=https://github.com/Milan0897/BYS_web_frontend.git"
set "BRANCH=main"

:: Detect git (PATH first, then bundled D:\BharatYatraSathi\git\cmd\git.exe)
where git >nul 2>&1
if %errorlevel%==0 (
    set "GIT=git"
) else if exist "D:\BharatYatraSathi\git\cmd\git.exe" (
    set "GIT=D:\BharatYatraSathi\git\cmd\git.exe"
) else (
    echo [ERROR] Git not found! Please install Git for Windows.
    pause
    exit /b 1
)

echo ==============================================
echo   Bharat Yatra Sathi Web -> GitHub Push
echo   Repo: %REPO_URL%
echo   Dir : %cd%
echo ==============================================
echo.

:: Initialize repo if .git does not exist yet
if not exist ".git" (
    echo [1/4] Initializing git repository...
    "%GIT%" init -b %BRANCH%
    if errorlevel 1 (
        "%GIT%" init
        "%GIT%" branch -M %BRANCH%
    )
)

:: Ensure origin remote points to the target repo
"%GIT%" remote get-url origin >nul 2>&1
if errorlevel 1 (
    "%GIT%" remote add origin %REPO_URL%
) else (
    "%GIT%" remote set-url origin %REPO_URL%
)

:: Ask for commit message (press Enter for timestamped default)
set "COMMIT_MSG="
set /p COMMIT_MSG="Enter commit message (or press Enter for auto): "
if "%COMMIT_MSG%"=="" (
    for /f "tokens=1-4 delims=/ " %%a in ('date /t') do set "TODAY=%%d-%%b-%%c"
    set "COMMIT_MSG=Update web frontend (%date% %time%)"
)

echo.
echo [2/4] Staging files...
"%GIT%" add -A

echo [3/4] Committing changes...
"%GIT%" commit -m "!COMMIT_MSG!"
if errorlevel 1 (
    echo [INFO] No new changes to commit, trying to push existing commits...
)

echo [4/4] Pushing to origin/%BRANCH%...
"%GIT%" push -u origin %BRANCH%
if errorlevel 1 (
    echo.
    echo [ERROR] Push failed!
    echo If this is a private repo, sign in when Git asks for credentials
    echo or use your GitHub Personal Access Token (PAT) as password.
    echo If the remote already has commits, run: git pull --rebase origin %BRANCH%
    pause
    exit /b 1
)

echo.
echo ==============================================
echo   [SUCCESS] Pushed to GitHub!
echo   Cloudflare Pages will auto-deploy shortly.
echo ==============================================
pause
