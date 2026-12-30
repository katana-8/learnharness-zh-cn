. (Join-Path $PSScriptRoot '检查环境.ps1')
$bak = Join-Path $PSScriptRoot 'backup'
if (!(Test-Path -LiteralPath $bak -PathType Container)) {
    throw '未找到本机 backup 文件夹，请使用当初执行汉化的工具包。'
}
$files = @(Get-ChildItem -LiteralPath $bak -Recurse -File -Filter '*.js')
if (!$files.Count) { throw '没有找到备份文件。' }
foreach ($file in $files) {
    $rel = $file.FullName.Substring($bak.Length + 1)
    $dest = Join-Path $next $rel
    if ($rel -notmatch '^(server\\chunks\\ssr|static\\chunks)\\[^\\]+\.js$' -or !(Test-Path -LiteralPath $dest -PathType Leaf)) {
        throw "备份与当前安装目录不匹配，已停止。请检查 $rel"
    }
}
foreach ($file in $files) {
    $dest = Join-Path $next $file.FullName.Substring($bak.Length + 1)
    Copy-Item -LiteralPath $file.FullName -Destination $dest -Force
}
Write-Output "已从本机备份还原 $($files.Count) 个文件。请手动启动 LearnHarness。"
