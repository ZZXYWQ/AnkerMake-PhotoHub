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
 #define ProductRevision "15"
#endif
#ifndef BuildLabel
 #define BuildLabel "Studio521"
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
AppVerName=ZZXlab · AnkerMake PhotoHub {#ProductVersion}.{#ProductRevision} {#BuildLabel} 公开测试版（未实机打印验证）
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
VersionInfoDescription=AnkerMake PhotoHub 插件 · 公开测试版安装程序
CloseApplications=no
RestartApplications=no
DisableWelcomePage=no
DisableProgramGroupPage=no
InfoBeforeFile={#ReleaseNoteFile}
UninstallLogMode=append
SetupLogging=yes
UsePreviousAppDir=yes

[Languages]
Name: "chinesesimp"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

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
Name: "{group}\卸载 PhotoHub"; Filename: "{uninstallexe}"; IconFilename: "{app}\{#BrandIconName}"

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
 HostPage := CreateInputDirPage(wpSelectDir, '选择 AnkerMake Studio', '插件将接入此目录中的原版软件',
  '请选择包含 eufymake studio.exe 的原版安装目录。请先保存设计并退出原软件。', False, '');
 HostPage.Add('原版软件目录：');
 DefaultHost := ExpandConstant('{param:HOSTROOT|}');
 if DefaultHost = '' then DefaultHost := FindInstalledHost;
 if DefaultHost = '' then DefaultHost := ExpandConstant('{localappdata}\eufyMake Studio');
 HostPage.Values[0] := DefaultHost;
 WizardForm.WelcomeLabel2.Caption := '此向导将安装 ZZXlab 的 AnkerMake PhotoHub 插件。' + #13#10#13#10 +
  '内含 AI 深度图、AI 笔触纹路模型及离线运行组件。' + #13#10 +
  '安装后无需单独配置 Python、ComfyUI 或下载模型。' + #13#10#13#10 +
  '本版本未实机打印验证。公开测试版可能存在 Bug，不保证及时更新修复。';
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
 WizardForm.StatusLabel.Caption := '正在检查内置运行组件和 AI 模型，无需另装开发环境…';
 if (not Exec(ExpandConstant('{tmp}\payload\bridge.exe'), '--self-check-report ' + Quote(ExpandConstant('{localappdata}\ZZXLAB\PhotoHub\runtime-check.json')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode)) or (ExitCode <> 0) then begin
  Result := '内置运行组件检查未通过，尚未修改 AnkerMake。请确认安装包下载完整。' + #13#10 +
   '检查结果：' + ExpandConstant('{localappdata}\ZZXLAB\PhotoHub\runtime-check.json');
  Exit;
 end;
 WizardForm.StatusLabel.Caption := '正在检查原版文件、编辑器版本和已有安装记录…';
 if (not Exec(PowerShell, IntegrationArgs('CheckInstall', ExpandConstant('{tmp}')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode)) or (ExitCode <> 0) then
  Result := '安装检查未通过。请保存并退出 AnkerMake，确认主程序为 5.2.1 或 5.1.3、编辑器为 1.26.02 或 1.25.04，然后重试。' + #13#10 +
   '详细日志：' + ExpandConstant('{localappdata}\ZZXLAB\PhotoHub\setup.log');
end;

procedure CurStepChanged(CurStep: TSetupStep);
var ExitCode: Integer;
begin
 if CurStep = ssPostInstall then begin
  WizardForm.StatusLabel.Caption := '正在安装插件、备份并校验原版文件…';
  if (not Exec(PowerShell, IntegrationArgs('Install', ExpandConstant('{tmp}')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode)) or (ExitCode <> 0) then
   RaiseException('插件接入未完成，请查看 ' + ExpandConstant('{localappdata}\ZZXLAB\PhotoHub\setup.log'));
 end;
end;

function InitializeUninstall: Boolean;
var ExitCode: Integer;
begin
 Result := Exec(PowerShell, '-NoProfile -ExecutionPolicy Bypass -File ' + Quote(ExpandConstant('{app}\Apply-Integration.ps1')) +
   ' -Action CheckUninstall -ProductRoot ' + Quote(ExpandConstant('{app}')) + ' -PackageRoot ' + Quote(ExpandConstant('{app}')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode) and (ExitCode = 0);
 if (not Result) and (not UninstallSilent) then MsgBox('卸载检查未通过。请保存并关闭 AnkerMake 后重试，作品和现有文件保持不变。', mbError, MB_OK);
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var ExitCode: Integer;
begin
 if CurUninstallStep = usUninstall then
  if (not Exec(PowerShell, '-NoProfile -ExecutionPolicy Bypass -File ' + Quote(ExpandConstant('{app}\Apply-Integration.ps1')) +
    ' -Action Uninstall -ProductRoot ' + Quote(ExpandConstant('{app}')) + ' -PackageRoot ' + Quote(ExpandConstant('{app}')), '', SW_HIDE, ewWaitUntilTerminated, ExitCode)) or (ExitCode <> 0) then
   RaiseException('原版恢复未完成，已停止卸载。请保留文件并查看安装日志。');
end;
