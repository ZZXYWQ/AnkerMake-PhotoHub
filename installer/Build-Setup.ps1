param([string]$PayloadRoot,[string]$Manifest,[string]$Output,[string]$BuildRoot,[string]$Compiler=$env:INNO_ISCC,[string]$ProductRevision,[string]$BuildLabel)
$ErrorActionPreference='Stop'
if(!$PayloadRoot){$PayloadRoot=Join-Path $PSScriptRoot '../payload'}
if(!$Manifest){$Manifest=Join-Path $PSScriptRoot '../manifest.json'}
if(!$Compiler){$found=Get-Command ISCC.exe -ErrorAction SilentlyContinue;if($found){$Compiler=$found.Source}}
if(!$Compiler){throw 'Set INNO_ISCC to the installed Inno Setup compiler. End users do not need the compiler.'}
$manifestPath=(Resolve-Path -LiteralPath $Manifest).ProviderPath
$spec=Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8|ConvertFrom-Json
if($spec.version -ne '0.8.8' -or $spec.buildVersion -notmatch '^0\.8\.8\.(0|[1-9]\d{0,3})$'){throw 'Unsupported installer version in manifest'}
$revision=$Matches[1]
if($spec.buildLabel -notmatch '^[A-Za-z0-9-]+$'){throw 'Invalid build label in manifest'}
if(($ProductRevision -and $ProductRevision -cne $revision) -or ($BuildLabel -and $BuildLabel -cne $spec.buildLabel)){
    throw 'Requested installer identity differs from the supplied manifest'
}
if(!$Output){$Output=Join-Path $PSScriptRoot ('../dist/ZZXlab-AnkerMake-PhotoHub-'+$spec.buildVersion+'-'+$spec.buildLabel+'-Win10-Win11-x64-Setup.exe')}
foreach($entry in @(@('depth','depth-anything-v2-small.onnx',$spec.bundledAiDepth.modelSha256),@('strokes','teed.onnx',$spec.bundledAiStrokes.modelSha256))){
 $file=Join-Path $PayloadRoot ('models/'+$entry[0]+'/'+$entry[1])
 if(!(Test-Path -LiteralPath $file) -or (Get-FileHash -LiteralPath $file).Hash.ToLower() -ne $entry[2]){throw 'Bundled AI model missing or changed'}
}
$outputPath=[IO.Path]::GetFullPath($Output)
[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($outputPath))|Out-Null
& $Compiler ('/DPayloadRoot='+[IO.Path]::GetFullPath($PayloadRoot)) ('/DManifestFile='+$manifestPath) ('/DOutputRoot='+[IO.Path]::GetDirectoryName($outputPath)) ('/DOutputBaseName='+[IO.Path]::GetFileNameWithoutExtension($outputPath)) ('/DProductRevision='+$revision) ('/DBuildLabel='+$spec.buildLabel) (Join-Path $PSScriptRoot 'PhotoHub.iss')
if($LASTEXITCODE){throw 'Inno Setup compilation failed'}
Get-Item -LiteralPath $outputPath|Select-Object FullName,Length
Get-FileHash -LiteralPath $outputPath
