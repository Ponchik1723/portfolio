param([int]$Port = 8765)
$env:PORT = "$Port"
Start-Process -FilePath "python" -ArgumentList "tools\serve.py" -WorkingDirectory $PSScriptRoot
Start-Sleep -Milliseconds 900
Start-Process "http://127.0.0.1:$Port/"
Start-Process "http://127.0.0.1:$Port/admin"
Write-Host "Витрина и админка открыты. Сервер работает в отдельном окне; остановка - Ctrl+C в нём."