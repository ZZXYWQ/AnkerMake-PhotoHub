# AnkerMake PhotoHub 0.8.8.16 Languages

[简体中文](#中文) · [English](#english) · [Windows 10/11 x64 EXE](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/download/v0.8.8.16/ZZXlab-AnkerMake-PhotoHub-0.8.8.16-Languages-Win10-Win11-x64-Setup.exe) · [SHA256SUMS.txt](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/download/v0.8.8.16/SHA256SUMS.txt)

## 中文

**公开测试版，未实机打印验证。** 本次测试没有向打印机发送任务。所有公开版本都可能存在较多问题，不保证及时更新或修复。正式制作前，请用相同材料和工艺先打小样。

### 这次更新了什么

安装向导和 PhotoHub 界面新增多语言支持。可选简体中文、繁体中文、英语、德语、日语、韩语、法语、意大利语、西班牙语、阿拉伯语、俄语、泰语和巴西葡萄牙语。阿拉伯语在插件区域从右向左排版。个别诊断信息会保留原文。

1. 打开 Studio 的普通编辑画布，在 PhotoHub 顶部菜单栏找到地球图标旁的语言列表。
2. 默认选择「跟随 Studio」，旁边显示识别到的语言。若识别有误或想单独更改插件语言，直接选择列表中的语言即可。手动选择会保存在本机，不改变 Studio 的语言。
3. 要恢复自动切换，选回列表第一项「跟随 Studio」。安装向导的语言单独选择。

### 安装、升级与卸载

同一个 EXE 支持 **Windows 10/11 x64、AnkerMake Studio 5.2.1 或 5.1.3、内置编辑器 1.26.02 或 1.25.04**。兼容范围与 0.8.8.15 相同。安装器还会校验实际文件，同一版本号的其他构建可能不兼容。

等当前打印结束，备份设计并退出 Studio。运行本页的 EXE，选择向导语言，确认 Studio 目录。安装完成后从桌面「AnkerMake + PhotoHub」启动。安装包已包含本机 AI 深度图和笔触纹路模型，用户无需单独构建或下载模型。卸载时先退出 Studio，再到 Windows「设置 → 应用」中找到 PhotoHub，选择卸载。

[安装与升级步骤](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/blob/v0.8.8.16/docs/新手安装与升级教程.md) · [功能和适用范围](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/blob/v0.8.8.16/docs/FEATURES.md)

### 已验证的内容

| 检查 | 结果与范围 |
| --- | --- |
| 语言切换 | 在离线模拟界面中逐一切换 13 种语言，检查了顶部和右键菜单、侧栏、墨量、工艺合成、浮雕和两种打印算法的选项。切换时测试输入值、焦点与六路墨量保持不变。自动跟随尚未在每一种实际 Studio 环境中验证。 |
| 安装包 | 解包核对了 13 种向导语言资源。打包组件在本机完成了墨线增强、连续面浮雕、AI 深度图及 AI 笔触纹路生成。 |
| 离线分色 | 30 格测试图生成 1452 × 1920 像素的六路 PRN。C、M、Y、K 四组色阶分别单调变化，未选墨路均为零。该文件中的两路白墨都为零，无法检验白墨渐变。 |

### 打印前请注意

Studio 5.2.1 仍可能把黑色重新分成多种彩墨。涉及 K 的设置需逐个工程确认是否接受再分色。需要保留独立黑版时，可为各层指定墨版并导出 C、M、Y、K、W 五页灰度 TIFF。**纯 K 是否混青、白墨中间档均匀度和半透明渐变颗粒仍待实物验证。**

卷轴超长图仍须**先横向导入，再在 Studio 内旋转 90°**，核对尺寸和进给方向后选择「超限图片优化算法」。旧版的长卷打样记录不能用于判断本版实物效果。

## English

**Public beta. No physical print tests were performed and no jobs were sent to a printer.** All public builds may contain bugs. Updates and fixes have no guaranteed schedule. Test a small sample on the same material with the same settings before production.

### What changed

The setup wizard and PhotoHub interface now offer 13 languages. Choose Simplified Chinese, Traditional Chinese, English, German, Japanese, Korean, French, Italian, Spanish, Arabic, Russian, Thai or Brazilian Portuguese. Arabic uses a right-to-left layout within PhotoHub. Some diagnostic messages may remain in their original language.

1. Open a design in Studio’s normal editing view. Find the language list beside the globe in the PhotoHub menu bar.
2. **Follow Studio** is the default. The detected language appears next to it. If detection is incorrect or you prefer another language, select it directly. PhotoHub remembers the choice locally and leaves Studio’s own language unchanged.
3. Select **Follow Studio** again to restore automatic switching. The setup wizard has a separate language choice.

### Installation, upgrades and removal

The same EXE supports **Windows 10/11 x64, AnkerMake Studio 5.2.1 or 5.1.3, and editor 1.26.02 or 1.25.04**. Compatibility is unchanged from 0.8.8.15. Setup checks the actual files, so other builds with the same version numbers may be incompatible.

Wait for active jobs to finish, back up your designs and exit Studio. Run the EXE linked above, choose a setup language and confirm the Studio folder. Launch **AnkerMake + PhotoHub** from the desktop. Both offline AI models are included. No separate build or model download is needed. To uninstall, exit Studio and remove PhotoHub under **Windows Settings → Apps**.

### What was tested

| Check | Result and limits |
| --- | --- |
| Language switching | Offline simulations covered all 13 languages across menus, context actions, side panels, ink settings, layer composition, relief and both print algorithm options. The test field retained its value and focus, and all six ink settings stayed unchanged. Automatic switching has yet to be verified in every live Studio language environment. |
| Package | Inspection of the extracted installer confirmed all 13 wizard language resources. The bundled components generated ink-line relief, smooth surfaces, AI depth maps and AI stroke textures locally. |
| Offline color separation | A 30-patch test produced a 1452 × 1920 six-plane PRN. Each CMYK ramp was monotonic and unselected channels were zero. Both white planes were empty, so this test cannot establish white ink gradient quality. |

### Before printing

Studio 5.2.1 may separate black into color inks again. Settings involving K require project-specific acceptance of this behavior. To preserve a separate K plate, assign each layer to a plate and export a five-page grayscale TIFF in C, M, Y, K, W order. **Physical tests are still needed to check for cyan in black, uneven midtone white and grain in translucent gradients.**

For oversized rolls, **import the image horizontally, then rotate it 90° inside Studio**. Check dimensions and feed direction before selecting the optimized algorithm for oversized images. Prints made with earlier releases do not establish output quality for this build.
