@echo off
chcp 65001 >nul
cd /d "%~dp0"

set PORT=8080

echo.
echo ========================================
echo   校园二手样本 - 本地访问
echo ========================================
echo.
echo 在任意浏览器地址栏输入（复制其一即可）:
echo   http://127.0.0.1:%PORT%/
echo   http://localhost:%PORT%/
echo.
echo 将新开一个窗口运行 HTTP 服务，关闭该窗口即停止服务。
echo ========================================
echo.

start "Campus-Secondhand-Server" cmd /k pushd "%~dp0" ^&^& python -m http.server %PORT%
ping 127.0.0.1 -n 3 >nul
start "" "http://127.0.0.1:%PORT%/"

echo 已尝试在默认浏览器中打开。若页面未加载，请稍等 1～2 秒再刷新。
pause
