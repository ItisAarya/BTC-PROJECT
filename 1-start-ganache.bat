@echo off
title Ganache Local Blockchain (Port 7545)
echo ===================================================
echo Starting Ganache Blockchain on http://127.0.0.1:7545
echo Network ID: 5777
echo Keep this window OPEN while testing the DApp!
echo ===================================================
ganache -p 7545 -i 5777
pause
