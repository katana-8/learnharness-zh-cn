$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'Programs\learnharness'
$app = Join-Path $root 'LearnHarness.exe'
$next = Join-Path $root 'resources\server\standalone\.next'
if (!(Test-Path -LiteralPath $app -PathType Leaf) -or !(Test-Path -LiteralPath $next -PathType Container)) {
    throw "没有找到 LearnHarness 的默认安装目录或界面文件，请检查 $root"
}
$version = (Get-Item -LiteralPath $app).VersionInfo.ProductVersion
if ($version -notin @('0.9.3', '0.9.3.0')) {
    throw "本经验包仅适用于 LearnHarness 0.9.3，检测到的版本为 $version。已停止。"
}
if (Get-Process -Name 'LearnHarness' -ErrorAction SilentlyContinue) {
    throw '请保存工作并完全退出 LearnHarness，再重新运行。'
}
