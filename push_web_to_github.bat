@echo off
cd /d "%~dp0"
set "REPO_URL=https://github.com/Milan0897/BYS_web_frontend.git"
set "BRANCH=main"

where git >nul 2>&1
if %errorlevel%==0 goto FOUND_GIT
if exist "D:\BharatYatraSathi\git\cmd\git.exe" goto FOUND_BUNDLED_GIT
echo [ERROR] Git not found! Please install Git for Windows.
pause
exit /b 1

:FOUND_GIT
set "GIT=git"
goto START

:FOUND_BUNDLED_GIT
set "GIT=D:\BharatYatraSathi\git\cmd\git.exe"
goto START

:START
echo ==============================================
echo   Bharat Yatra Sathi Web - GitHub Push
echo   Repo: %REPO_URL%
echo   Dir : %cd%
echo ==============================================
echo.

if exist ".git" goto HAS_GIT
echo [1/4] Initializing git repository...
"%GIT%" init -b %BRANCH%
if errorlevel 1 (
    "%GIT%" init
    "%GIT%" branch -M %BRANCH%
)

:HAS_GIT
"%GIT%" remote get-url origin >nul 2>&1
if errorlevel 1 (
    "%GIT%" remote add origin %REPO_URL%
) else (
    "%GIT%" remote set-url origin %REPO_URL%
)

set "COMMIT_MSG="
set /p COMMIT_MSG="Enter commit message (or press Enter for auto): "
if not "%COMMIT_MSG%"=="" goto DO_COMMIT
set "COMMIT_MSG=Update web frontend"

:DO_COMMIT
echo.
echo [2/4] Staging files...
"%GIT%" add -A

echo [3/4] Committing changes...
"%GIT%" commit -m "%COMMIT_MSG%"
if errorlevel 1 echo [INFO] Nothing new to commit - continuing to push...

echo [4/5] Syncing remote commits...
"%GIT%" pull --rebase --allow-unrelated-histories origin %BRANCH%
if errorlevel 1 (
    "%GIT%" rebase --abort >nul 2>&1
    echo [WARN] Rebase conflict detected - merging with local files preferred...
    "%GIT%" pull --no-rebase --allow-unrelated-histories -X ours origin %BRANCH%
)

echo [5/5] Pushing to origin/%BRANCH%...
"%GIT%" push -u origin %BRANCH%
if errorlevel 1 goto PUSH_FAILED

echo.
echo ==============================================
echo   [SUCCESS] Pushed to GitHub!
echo   Cloudflare Pages will auto-deploy shortly.
echo ==============================================
echo.
pause
exit /b 0

:PUSH_FAILED
echo.
echo ==============================================
echo   [ERROR] Push failed! Read the error above.
echo   - If asked for password, paste your GitHub PAT (ghp_...)
echo   - If remote has commits, try pulling first.
echo ==============================================
echo.
pause
exit /b 1
