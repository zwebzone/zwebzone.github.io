param(
  [string]$SourceDir = "photo_originals",
  [string]$OutputDir = "static/images/photos_display",
  [int]$MaxLongEdge = 1600,
  [long]$JpegQuality = 82,
  [switch]$Force
)

$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

function Get-Encoder($mimeType) {
  [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq $mimeType } |
    Select-Object -First 1
}

function Save-Jpeg($image, $path, $quality) {
  $encoder = Get-Encoder "image/jpeg"
  $qualityParam = [System.Drawing.Imaging.Encoder]::Quality
  $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters 1
  $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter $qualityParam, $quality
  $image.Save($path, $encoder, $encoderParams)
  $encoderParams.Dispose()
}

$sourceRoot = Resolve-Path -LiteralPath $SourceDir
$outputRoot = if (Test-Path -LiteralPath $OutputDir) {
  Resolve-Path -LiteralPath $OutputDir
} else {
  New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
  Resolve-Path -LiteralPath $OutputDir
}

$imageExtensions = @(".jpg", ".jpeg", ".png", ".webp")
$processed = 0
$skipped = 0
$trimChars = @([System.IO.Path]::DirectorySeparatorChar, [System.IO.Path]::AltDirectorySeparatorChar)
$sourcePrefix = $sourceRoot.Path.TrimEnd($trimChars) + [System.IO.Path]::DirectorySeparatorChar

Get-ChildItem -LiteralPath $sourceRoot -Recurse -File | Where-Object {
  $imageExtensions -contains $_.Extension.ToLowerInvariant()
} | ForEach-Object {
  $relativePath = $_.FullName.Substring($sourcePrefix.Length)
  $outputPath = Join-Path $outputRoot.Path $relativePath
  $outputParent = Split-Path -Parent $outputPath
  if (-not (Test-Path -LiteralPath $outputParent)) {
    New-Item -ItemType Directory -Path $outputParent -Force | Out-Null
  }

  if ((-not $Force) -and (Test-Path -LiteralPath $outputPath)) {
    $sourceTime = (Get-Item -LiteralPath $_.FullName).LastWriteTimeUtc
    $outputTime = (Get-Item -LiteralPath $outputPath).LastWriteTimeUtc
    if ($outputTime -ge $sourceTime) {
      $skipped += 1
      return
    }
  }

  $sourceImage = [System.Drawing.Image]::FromFile($_.FullName)
  try {
    $scale = [Math]::Min(1.0, $MaxLongEdge / [Math]::Max($sourceImage.Width, $sourceImage.Height))
    $targetWidth = [Math]::Max(1, [int][Math]::Round($sourceImage.Width * $scale))
    $targetHeight = [Math]::Max(1, [int][Math]::Round($sourceImage.Height * $scale))

    $targetImage = New-Object System.Drawing.Bitmap $targetWidth, $targetHeight
    try {
      $targetImage.SetResolution($sourceImage.HorizontalResolution, $sourceImage.VerticalResolution)
      $graphics = [System.Drawing.Graphics]::FromImage($targetImage)
      try {
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.DrawImage($sourceImage, 0, 0, $targetWidth, $targetHeight)
      } finally {
        $graphics.Dispose()
      }

      Save-Jpeg $targetImage $outputPath $JpegQuality
      (Get-Item -LiteralPath $outputPath).LastWriteTimeUtc = (Get-Item -LiteralPath $_.FullName).LastWriteTimeUtc
      $processed += 1
    } finally {
      $targetImage.Dispose()
    }
  } finally {
    $sourceImage.Dispose()
  }
}

Write-Host "Processed: $processed"
Write-Host "Skipped: $skipped"
Write-Host "Output: $($outputRoot.Path)"
