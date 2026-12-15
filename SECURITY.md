# 安全问题

当前公开安装包为 **PhotoHub 0.8.8.16 Languages 公开测试版**（功能版本 0.8.8），仅适配 **AnkerMake Studio 5.2.1 或 5.1.3 / 编辑器 1.26.02 或 1.25.04 / Windows 10/11 x64**。**本版本未实机打印验证。** 请从[本版发布页](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.8.8.16)下载，并核对[安装包 SHA256](docs/public-release.json)。历史版本仅供存档。所有公开版本都是测试版，可能存在较多 Bug，没有固定更新或修复时限。适用法律规定的强制义务仍然有效。自动检查通过不代表安装包已通过安全审计或所有工艺已实物验收。

插件界面支持 13 种语言，默认跟随 Studio。可在普通编辑画布顶部点击地球图标选择语言，或选择 **跟随 Studio** 恢复自动切换。安装向导单独选择语言。部分诊断信息可能仍显示中文，译文尚未全部经过母语使用者校对。

请勿在公开 Issue 中粘贴凭据、桥接 token、账号资料、私有项目、抓包或可利用的敏感细节。若仓库已启用 GitHub 的私有漏洞报告，请通过 Security → Report a vulnerability 提交。否则先创建不含漏洞细节的联系请求。

桥接服务设计为仅绑定回环地址，并对改变状态的请求校验随机 token。原生组件校验宿主及 RIP DLL 哈希。仍需独立检查文件来源和安全性。宿主的本地调试端口仅供本机插件使用，不应暴露到局域网或公网。不要公开设备序列号。打印结束后再安装、卸载或更新，先备份设计。

## English

The current public installer is **PhotoHub 0.8.8.16 Languages Public Beta** (feature version 0.8.8), for **AnkerMake Studio 5.2.1 or 5.1.3 / editor 1.26.02 or 1.25.04 / Windows 10 or 11 x64**. **No physical print was performed with this release.** See the [release page](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.8.8.16) and [installer SHA256](docs/public-release.json). Older versions are kept for reference.

PhotoHub supports 13 interface languages. It follows Studio by default. Use the globe in the top toolbar in editing mode to select a language or return to **Follow Studio**. The wizard has a separate language setting. Some diagnostics may still appear in Chinese, and native speakers have yet to review all translations.

All public releases are betas with possible bugs and no guaranteed fix schedule, subject to mandatory law. CI success is not a security certification or hardware validation. Never post credentials, serial numbers, private designs, captures, or exploit details publicly. Use **Security → Report a vulnerability** if available. Otherwise, open a sanitized contact request first. Ordinary bugs belong in [Issues](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/issues) with versions and reproduction steps.

Keep the bridge and debugging ports on loopback only. Token and hash checks alone cannot establish complete security. This unofficial plugin does not grant host-vendor permissions. Back up designs and wait until printing finishes before installation, removal, or updates.
