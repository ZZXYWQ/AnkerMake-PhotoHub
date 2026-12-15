#ifndef PayloadRoot
  #error Supply /DPayloadRoot=...
#endif
#ifndef OutputRoot
  #error Supply /DOutputRoot=...
#endif
#define ProductVersion "0.8.8"
#include "branding\brand-assets.iss"
#ifndef ManifestFile
 #define ManifestFile "..\manifest.json"
#endif
#ifndef ProductRevision
 #define ProductRevision "16"
#endif
#ifndef BuildLabel
 #define BuildLabel "Languages"
#endif
#ifndef OutputBaseName
 #define OutputBaseName "ZZXlab-AnkerMake-PhotoHub-" + ProductVersion + "." + ProductRevision + "-" + BuildLabel + "-Win10-Win11-x64-Setup"
#endif
#ifndef ReleaseNoteFile
 #define ReleaseNoteFile "release-note-local-ink.txt"
#endif

[Setup]
AppId={{AC6B44DD-D70F-4C29-B206-AFB9F3A0A7C8}
AppName=ZZXlab · AnkerMake PhotoHub
AppVersion={#ProductVersion}.{#ProductRevision}
AppVerName=ZZXlab · AnkerMake PhotoHub {#ProductVersion}.{#ProductRevision} {#BuildLabel} Beta
AppPublisher=ZZXlab
DefaultDirName={localappdata}\ZZXLAB\AnkerMake PhotoHub
DefaultGroupName=ZZXlab
AllowNoIcons=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64os
ArchitecturesInstallIn64BitMode=x64os
MinVersion=10.0
WizardStyle=modern
WizardSizePercent=110
WizardImageFile=branding\wizard.bmp
WizardSmallImageFile=branding\wizard-small.bmp
SetupIconFile=branding\{#BrandIconName}
UninstallDisplayIcon={app}\{#BrandIconName}
Compression=lzma2/fast
SolidCompression=yes
OutputDir={#OutputRoot}
OutputBaseFilename={#OutputBaseName}
VersionInfoVersion={#ProductVersion}.{#ProductRevision}
VersionInfoCompany=ZZXlab
VersionInfoDescription=AnkerMake PhotoHub multilingual beta setup
CloseApplications=no
RestartApplications=no
DisableWelcomePage=no
DisableProgramGroupPage=no
ShowLanguageDialog=yes
; Beta · 未实机打印验证 · no physical print tests
UninstallLogMode=append
SetupLogging=yes
UsePreviousAppDir=yes

#include "wizard-languages.iss"

[Files]
Source: "Manage-Plugin.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "Start-PhotoHub.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "Apply-Integration.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "Launch-PhotoHub.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#ManifestFile}"; DestDir: "{app}"; DestName: "manifest.json"; Flags: ignoreversion
Source: "branding\ZZXLAB.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "branding\{#BrandIconName}"; DestDir: "{app}"; Flags: ignoreversion
Source: "branding\brand-icon.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\docs\新手安装与升级教程.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\docs\FEATURES.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#PayloadRoot}\*"; DestDir: "{tmp}\payload"; Flags: dontcopy recursesubdirs createallsubdirs

[Icons]
Name: "{group}\AnkerMake + PhotoHub"; Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ""{app}\Launch-PhotoHub.ps1"""; WorkingDir: "{app}"; IconFilename: "{app}\{#BrandIconName}"
Name: "{group}\{cm:UninstallProgram,PhotoHub}"; Filename: "{uninstallexe}"; IconFilename: "{app}\{#BrandIconName}"

[UninstallDelete]
Type: files; Name: "{app}\installation.json"

[Code]
var HostPage: TInputDirWizardPage;

function Quote(const S: String): String;
begin Result := '"' + S + '"'; end;

function PowerShell: String;
begin Result := ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'); end;

function HostAt(const Folder: String): String;
begin
 Result := '';
 if (Folder <> '') and FileExists(AddBackslash(Folder) + 'eufymake studio.exe') then Result := Folder;
end;

function HostFromRegistry(RootKey: Integer): String;
var Names: TArrayOfString; I, Comma: Integer; Key, DisplayName, Folder, Icon: String;
begin
 Result := '';
 Key := 'Software\Microsoft\Windows\CurrentVersion\Uninstall';
 if not RegGetSubkeyNames(RootKey, Key, Names) then Exit;
 for I := 0 to GetArrayLength(Names) - 1 do begin
  if RegQueryStringValue(RootKey, Key + '\' + Names[I], 'DisplayName', DisplayName) then begin
   DisplayName := Lowercase(DisplayName);
   if (Pos('ankermake', DisplayName) > 0) or (Pos('anker make', DisplayName) > 0) or (Pos('eufymake', DisplayName) > 0) then begin
    if RegQueryStringValue(RootKey, Key + '\' + Names[I], 'InstallLocation', Folder) then Result := HostAt(Folder);
    if (Result = '') and RegQueryStringValue(RootKey, Key + '\' + Names[I], 'DisplayIcon', Icon) then begin
     StringChangeEx(Icon, '"', '', True);
     Comma := Pos(',', Icon); if Comma > 0 then Icon := Copy(Icon, 1, Comma - 1);
     Result := HostAt(ExtractFileDir(Icon));
    end;
    if Result <> '' then Exit;
   end;
  end;
 end;
end;

function FindInstalledHost: String;
begin
 Result := HostFromRegistry(HKCU);
 if Result = '' then Result := HostFromRegistry(HKLM64);
 if Result = '' then Result := HostFromRegistry(HKLM32);
 if Result = '' then Result := HostAt(ExpandConstant('{localappdata}\eufyMake Studio'));
 if Result = '' then Result := HostAt(ExpandConstant('{localappdata}\AnkerMake Studio'));
 if Result = '' then Result := HostAt(ExpandConstant('{autopf}\eufyMake Studio'));
 if Result = '' then Result := HostAt(ExpandConstant('{autopf}\AnkerMake Studio'));
end;

function IntegrationArgs(const Action, PackageRoot: String): String;
begin
 Result := '-NoProfile -ExecutionPolicy Bypass -File ' + Quote(PackageRoot + '\Apply-Integration.ps1') +
   ' -Action ' + Action + ' -ProductRoot ' + Quote(ExpandConstant('{app}')) + ' -PackageRoot ' + Quote(PackageRoot);
 if Action = 'Install' then Result := Result + ' -HostRoot ' + Quote(HostPage.Values[0]);
 if Action = 'CheckInstall' then Result := Result + ' -HostRoot ' + Quote(HostPage.Values[0]);
 if ExpandConstant('{param:EDITORROOT|}') <> '' then Result := Result + ' -EditorRoot ' + Quote(ExpandConstant('{param:EDITORROOT|}'));
 if ExpandConstant('{param:SUPPORTROOT|}') <> '' then Result := Result + ' -SupportRoot ' + Quote(ExpandConstant('{param:SUPPORTROOT|}'));
 if ExpandConstant('{param:DATAROOT|}') <> '' then Result := Result + ' -DataRoot ' + Quote(ExpandConstant('{param:DATAROOT|}'));
 if ExpandConstant('{param:SHORTCUTPATH|}') <> '' then Result := Result + ' -ShortcutPath ' + Quote(ExpandConstant('{param:SHORTCUTPATH|}'));
end;

procedure InitializeWizard;
var DefaultHost: String;
begin
 HostPage := CreateInputDirPage(wpSelectDir, CustomMessage('PHLocation'), CustomMessage('PHSelectStudio'),
  CustomMessage('PHInstructions'), False, '');
 HostPage.Add(CustomMessage('PHLocation'));
 DefaultHost := ExpandConstant('{param:HOSTROOT|}');
 if DefaultHost = '' then DefaultHost := FindInstalledHost;
 if DefaultHost = '' then DefaultHost := ExpandConstant('{localappdata}\eufyMake Studio');
 HostPage.Values[0] := DefaultHost;
 WizardForm.WelcomeLabel2.Caption := CustomMessage('PHIntro') + #13#10#13#10 +
  'Studio 5.2.1 / 5.1.3   |   Editor 1.26.02 / 1.25.04' + #13#10#13#10 + CustomMessage('PHBetaWarning');
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var ExitCode: Integer;
begin
 Result := '';
 ExtractTemporaryFile('Manage-Plugin.ps1');
 ExtractTemporaryFile('Start-PhotoHub.ps1');
 ExtractTemporaryFile('Apply-Integration.ps1');
 ExtractTemporaryFile('manifest.json');
 ExtractTemporaryFile('ZZXLAB.ico');
 ExtractTemporaryFile('{#BrandIconName}');
 ExtractTemporaryFile('brand-icon.json');
 ExtractTemporaryFiles('{tmp}\payload\*');
 ForceDirectories(ExpandConstant('{localappdata}\ZZXLAB\PhotoHub'));
 WizardForm.StatusLabel.Caption := CustomMessage('PHCheckAI');
 if (not Exec(ExpandConstant('{tmp}\payload\bridge.exe'), '--self-check-report ' + Quote(ExpandConstant('{localappdata}\ZZXLAB\PhotoHub\runtime-check.json')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode)) or (ExitCode <> 0) then begin
  Result := CustomMessage('PHCheckError') + #13#10 + ExpandConstant('{localappdata}\ZZXLAB\PhotoHub\runtime-check.json');
  Exit;
 end;
 WizardForm.StatusLabel.Caption := CustomMessage('PHCheckStudio');
 if (not Exec(PowerShell, IntegrationArgs('CheckInstall', ExpandConstant('{tmp}')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode)) or (ExitCode <> 0) then
  Result := CustomMessage('PHCloseStudio') + #13#10 + 'Studio 5.2.1 / 5.1.3   |   Editor 1.26.02 / 1.25.04' + #13#10 + ExpandConstant('{localappdata}\ZZXLAB\PhotoHub\setup.log');
end;

procedure CurStepChanged(CurStep: TSetupStep);
var ExitCode: Integer;
begin
 if CurStep = ssPostInstall then begin
  WizardForm.StatusLabel.Caption := CustomMessage('PHBackingUp');
  if (not Exec(PowerShell, IntegrationArgs('Install', ExpandConstant('{tmp}')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode)) or (ExitCode <> 0) then
   RaiseException(CustomMessage('PHInstallFail') + #13#10 + ExpandConstant('{localappdata}\ZZXLAB\PhotoHub\setup.log'));
 end;
end;

function InitializeUninstall: Boolean;
var ExitCode: Integer;
begin
 Result := Exec(PowerShell, '-NoProfile -ExecutionPolicy Bypass -File ' + Quote(ExpandConstant('{app}\Apply-Integration.ps1')) +
   ' -Action CheckUninstall -ProductRoot ' + Quote(ExpandConstant('{app}')) + ' -PackageRoot ' + Quote(ExpandConstant('{app}')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode) and (ExitCode = 0);
 if (not Result) and (not UninstallSilent) then MsgBox(CustomMessage('PHSaveFirst'), mbError, MB_OK);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var ExitCode: Integer;
begin
 if CurUninstallStep = usUninstall then
  if (not Exec(PowerShell, '-NoProfile -ExecutionPolicy Bypass -File ' + Quote(ExpandConstant('{app}\Apply-Integration.ps1')) +
    ' -Action Uninstall -ProductRoot ' + Quote(ExpandConstant('{app}')) + ' -PackageRoot ' + Quote(ExpandConstant('{app}')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode)) or (ExitCode <> 0) then
   RaiseException(CustomMessage('PHRestoreFailed'));
end;
