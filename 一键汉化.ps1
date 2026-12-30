. (Join-Path $PSScriptRoot '检查环境.ps1')
$node = (Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
foreach ($s in @('patch.js', 'pass2.js', 'pass3.js')) {
    & $node (Join-Path $PSScriptRoot $s)
    if ($LASTEXITCODE -ne 0) {
        throw "执行 $s 时出错，部分文件可能已修改。请查看上方提示，必要时运行一键还原.ps1。"
    }
}
Write-Output '三轮补丁已运行。请查看上面的命中统计，保留 backup 文件夹并手动启动 LearnHarness。'
