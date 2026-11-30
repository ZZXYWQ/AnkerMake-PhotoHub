# AnkerMake PhotoHub 插件 0.6.1 公开测试版

> **历史发布记录，不是当前推荐安装包。** 当前公开版为 [0.8.7.4 FlatPreviewFix](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.8.7.4-flatpreviewfix-public-beta)，仅适配 Studio 5.1.3 / 编辑器 1.25.04 / Windows 10/11 x64。下文旧版适配和测试结果只属于原版本，不能据此认定可装到新版。

> **历史版本，仅适配旧版 Studio 5.0.4 / 编辑器 1.22.03，不能安装到 5.1.3。** 历史 Studio 5.1.3 / 编辑器 1.23.02 对应下载 [0.7.0 StartupFix2 公开测试版](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.7.0-startupfix2-public-beta)。以下为旧版发布记录，不代表当前推荐版本。

**本项目所有公开版本均为测试版，可能存在较多 Bug。不保证及时更新或修复，没有固定更新计划。请先备份设计，自行评估。**

此版本作为 Public Beta / Pre-release 发布，不是稳定版。仅适配 **AnkerMake Studio 5.0.4 + 编辑器 1.22.03 + Windows 10/11 x64**。其他新旧宿主不能使用；不要通过修改版本号或跳过哈希校验强行安装。

**PhotoHub 0.6.0 及更早版不要用于逐图层分墨路任务，请升级到 0.6.1。**

## 下载哪个文件

普通使用者只需下载 Assets 中的：

`PhotoHub-AnkerMake-Plugin-0.6.1-Public-Beta-Win10-Win11-x64.exe`

`SHA256SUMS.txt` 用于核对下载文件。GitHub 自动提供的 Source code 压缩包供开发者使用，不能当作安装包直接安装。

安装包内附许可证、第三方声明、新手安装与升级教程及更新记录，不包含原版软件、原版分色 DLL、ICC 或用户设计。

## 使用与升级

请先阅读 [从零开始的安装与升级教程](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/blob/main/docs/新手安装与升级教程.md)，其中写明官方原版下载入口、UV/3D 下载项区分、Studio/编辑器版本检查、安装、首次测试、更新、卸载和排错。

现有打印任务结束 → 保存所有设计 → 完全退出 Studio → 运行安装包选择“安装 / 升级” → 重开项目并逐层核对设置。

## 本次变化与验证

- 修复卷材 PNG 旋转打包丢失墨路策略。
- 补上原版逐层工艺/卷材的原生分色路径接入。
- 校正 C/M/Y/K 勾选与原生 K/C/M/Y 输出平面的对应关系。
- 本机实际 PSD 四层分别设置四个彩色墨路，完整离线生成四份 PRN，检查 548,989,024 个打印位置：未选墨路全部为零，允许喷点与同次原版输出一致，四个彩色墨路都有真实非零数据。
- **没有向打印机发送测试任务，没有实际喷墨验证。** 不代表所有设备、材料、工艺和文件均通过测试。

PSD 支持范围、半透明重叠的墨路并集语义、原版 RGB/ICC 合成限制和已知边界详见 README。请使用 Issues 反馈脱敏复现步骤；不要上传 token、账号信息或私有设计。

## 致谢

