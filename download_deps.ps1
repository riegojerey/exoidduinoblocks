# Downloads the front-end libraries into libs/ (Blockly, Prism, Font Awesome).
# The files are already committed; run this only to refresh or change versions.
# Versions must match what index.html and app.js expect.
$ErrorActionPreference = "Stop"

$blocklyVersion = "13.5.1"
$prismVersion = "1.30.0"
$fontAwesomeVersion = "6.7.2"
$cdn = "https://cdn.jsdelivr.net/npm"

function Get-File($url, $output) {
    New-Item -ItemType Directory -Force -Path (Split-Path $output -Parent) | Out-Null
    Invoke-WebRequest -Uri $url -OutFile $output
    Write-Host "Downloaded $url"
}

# Blockly: core + standard blocks (blockly.min.js), English messages, and media.
# app.js sets `media: 'libs/blockly/media/'` so icons and sounds load offline.
Get-File "$cdn/blockly@$blocklyVersion/blockly.min.js" "libs\blockly\blockly.min.js"
Get-File "$cdn/blockly@$blocklyVersion/msg/en.js" "libs\blockly\en.min.js"
Get-File "$cdn/blockly@$blocklyVersion/LICENSE" "libs\blockly\LICENSE"
$blocklyMedia = @(
    "1x1.gif", "click.mp3", "delete-icon.svg", "delete.mp3", "disconnect.mp3", "drop.mp3",
    "dropdown-arrow.svg", "foldout-icon.svg", "handclosed.cur", "handdelete.cur", "handopen.cur",
    "pilcrow.png", "quote0.png", "quote1.png", "resize-handle.svg", "sprites.svg"
)
foreach ($file in $blocklyMedia) {
    Get-File "$cdn/blockly@$blocklyVersion/media/$file" "libs\blockly\media\$file"
}

# Prism: prism-cpp extends prism-c, so both are needed.
foreach ($file in @("components/prism-core.min.js", "components/prism-clike.min.js",
                    "components/prism-c.min.js", "components/prism-cpp.min.js",
                    "themes/prism-okaidia.min.css")) {
    Get-File "$cdn/prismjs@$prismVersion/$file" ("libs\prism\" + $file.Replace('/', '\'))
}

# Font Awesome Free
Get-File "$cdn/@fortawesome/fontawesome-free@$fontAwesomeVersion/css/all.min.css" "libs\fontawesome\css\all.min.css"
Get-File "$cdn/@fortawesome/fontawesome-free@$fontAwesomeVersion/LICENSE.txt" "libs\fontawesome\LICENSE.txt"
foreach ($font in @("fa-brands-400", "fa-regular-400", "fa-solid-900", "fa-v4compatibility")) {
    foreach ($ext in @("woff2", "ttf")) {
        Get-File "$cdn/@fortawesome/fontawesome-free@$fontAwesomeVersion/webfonts/$font.$ext" "libs\fontawesome\webfonts\$font.$ext"
    }
}

Write-Host "Front-end libraries downloaded. Arduino CLI and its cores are set up by setup.ps1."
