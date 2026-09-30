@echo off
title Deploying Smart Contract to Ganache
echo ===================================================
echo 1. Compiling Smart Contracts...
call truffle compile

echo.
echo 2. Migrating/Deploying to Ganache Development Network...
call truffle migrate --reset --network development

echo.
echo 3. Syncing Contract Artifact to Client...
copy /y build\contracts\Voting.json client\contracts\Voting.json

echo.
echo ===================================================
echo Deployment Complete! You can now start the frontend.
echo ===================================================
pause
