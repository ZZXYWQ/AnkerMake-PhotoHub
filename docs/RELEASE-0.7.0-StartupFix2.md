# AnkerMake PhotoHub 插件 0.7.0 StartupFix2 公开测试版

> **历史发布记录，不是当前推荐安装包。** 当前公开版为 [0.8.7.4 FlatPreviewFix](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.8.7.4-flatpreviewfix-public-beta)，仅适配 Studio 5.1.3 / 编辑器 1.25.04 / Windows 10/11 x64。下文旧版适配和测试结果只属于原版本，不能据此认定可装到新版。

**所有版本均为测试版，可能存在较多 Bug；不保证及时更新或修复，没有固定更新计划。** 本次继续以 Pre-release 发布。

## 下载与升级

下载 `PhotoHub-AnkerMake-Plugin-0.7.0-StartupFix2-Win10-Win11-x64.exe` 即可。`SHA256SUMS.txt` 提供可选完整性校验。功能版本仍为 0.7.0，安装器文件版本为 0.7.0.2，窗口标题增加 StartupFix2 标识。

等已有打印结束，保存设计并完全退出 AnkerMake Studio，运行此 EXE 选择“安装 / 升级”，可直接覆盖已有 0.7.0。随后从原版或 PhotoHub 快捷方式启动。卸载也使用同一 EXE，保留设计。

仍只适配 **AnkerMake Studio 5.1.3 / 编辑器 1.23.02**。Windows 10/11 x64 家庭、专业、企业版共用此包，依赖已内置；尚未实测所有系统构建。0.6.x 不能用于该宿主环境。

详细步骤见 [新手安装与升级教程](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/blob/main/docs/新手安装与升级教程.md)，包括原版 UV 软件及编辑器的下载、升级、版本检查、安装和卸载。

## 修复内容

- 修复部分安装环境中目录重定向导致桌面/任务栏快捷方式找不到脚本的问题；独立启动配置使用普通 Windows 进程可访问的实际路径。
- 重复点击启动图标时，恢复并激活已有的后台或最小化窗口，而不是直接退出。
- 冷启动及回退原版时明确要求正常显示窗口。
- 增加启动阶段和耗时日志，不记录账号和设计内容，保留启动文件哈希、回环连接检查及图形兼容参数。

## 验证范围

路径修复后，使用资源管理器实际双击原桌面快捷方式完成冷启动，约 8 秒出现窗口。两个桌面和两个任务栏快捷方式均已修正到同一可访问的脚本；此前窗口恢复修复也已做入口检查。Windows PowerShell 模拟测试覆盖首次启动、已有窗口恢复、哈希拒绝、短暂 IO 重试和异常脱敏，安装包载荷完整性校验通过。速度仅为本机测试结果。

本次只修改启动器及说明，未重新执行整套 RIP/打印数据生成测试。图片、PSD、轮廓和逐层 CMYK 的原验证范围见 [0.7.0 验证记录](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/blob/main/docs/VERIFICATION-0.7.0.md)。**没有实际打印。**

退出后的偶发残留进程原因尚未定位，本次不声称彻底解决所有启动故障；本次也不涉及地区检测或网络分流。

欢迎通过 Issues 提供复现步骤和脱敏日志，请勿上传账号令牌或私有设计。
