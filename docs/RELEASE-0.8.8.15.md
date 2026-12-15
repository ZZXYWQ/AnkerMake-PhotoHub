# AnkerMake PhotoHub 0.8.8.15 Studio521 公开测试版 · 未实机打印验证

> **本版本仅完成电脑端验证，未向打印机发送任务，未喷墨。** 早期版本的打样和长卷实物记录不能用于判断本版效果。正式制作前，请用相同材料和工艺先打小样。

Windows 10/11 x64，AnkerMake Studio 5.2.1 或 5.1.3，内置编辑器 1.26.02 或 1.25.04。安装器会核对实际文件。其他版本和同版本号的不同构建尚未验证。插件界面目前仅支持中文，英文版计划后续推出，时间未定。

[下载 Windows 单文件安装包](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/download/v0.8.8.15/ZZXlab-AnkerMake-PhotoHub-0.8.8.15-Studio521-Win10-Win11-x64-Setup.exe) · [发布页和 SHA256SUMS.txt](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.8.8.15)

## 安装与升级

等打印结束，备份设计并退出 Studio。运行 EXE，确认原版软件目录，完成安装后从桌面「AnkerMake + PhotoHub」打开。两种 AI 模型和运行组件已内置。卸载时先退出 Studio，再到 Windows 设置中的「已安装的应用」或「应用和功能」选择 PhotoHub 并卸载。

## 从 0.8.8.13 升级

- **新增 Studio 5.2.1 适配。** 支持分层编辑、色块拆层、轮廓、墨量、平面工艺遮罩与预览。5.1.3 保留原有墨路处理方式。
- **修复 PSD 上下层颠倒。** 导入保留位置、透明度和隐藏状态。已有工程不会自动重排。若之前导入时层序错误，请备份后从原 PSD 重新导入。
- **修复多段遮罩编号冲突。** 若组内独立设置可能丢失，按提示解组。普通底图和独立墨版混合时，给重叠图层明确指定墨版。
- **修复超长图片读取。** 卷轴超长图请先横向导入，再在 Studio 内旋转 90°，核对尺寸后选超限图片优化算法。
- **加入大板与迷你板相机校准。** 在「窗口 → 相机校准」分别生成点阵，导入照片后检查误差。仅校正照片，不更改固件或实时取景。

## 已检查的内容

| 检查 | 电脑端结果 |
|---|---|
| 安装与启动 | 四组主程序和编辑器文件副本完成安装、卸载及恢复校验。5.2.1 搭配 1.26.02 实际启动并重新打开设计。 |
| 画布与分层 | 检查了菜单、轮廓、色块、PSD 组内外层序与透明度、工艺合成、独立设置、半透明和 DTF 数据。并未逐一在实体设备上验证所有工艺。 |
| 超长图和预览 | 一张 51,160 × 1,924 像素 JPEG 以单对象读取，字节哈希保持一致，首、中、尾可绘制。检查了非正方形卷轴数据与旋转几何。 |
| 本机浮雕 | 打包组件完成墨线、连续面、AI 深度图和 AI 笔触纹路生成。两种板型仅用合成点阵检查，实机校正精度未知。 |
| 55 格色阶工程 | 复制工程中的 142 个图层，配合测试遮罩，调用 Studio 本地打包功能并检查彩色 PNG、遮罩和配置。CMYK 各有 11 档。白墨行底色保持 RGB 黑，50% 档遮罩覆盖率 50.3%，光油关闭。 |
| 30 格本机分色实验 | 5.2.1 本机分色引擎生成 1452 × 1920 的六路 PRN 文件。测试格未选墨路数据为零。此结果只适用于该实验文件。 |

## 仍待实机验证

**不能保证纯 K 不混青。** 5.2.1 的常规任务仍可能由 Studio 对 RGB 黑重新分色。需要保留独立 K 版时，可指定墨版后导出五页灰度 TIFF。接受混彩风险后，才在右侧墨水模式为当前工程勾选兼容分色。

白墨中间档均匀性、半透明渐变颗粒、卷材长图条纹和最终出墨量均未实测。半透明效果受基材和工艺影响。所有版本均为测试版，可能存在较多问题，不保证及时更新或修复。

## English

**Public beta 0.8.8.15 has not been tested on a physical printer. No job was sent and no ink was used.** Windows 10/11 x64, Studio 5.2.1 or 5.1.3, editor 1.26.02 or 1.25.04. The plugin UI is Chinese only. An English UI is planned.

This update fixes PSD stacking order and long-image loading, checks per-layer settings during print preparation, and includes photo correction for both bed sizes. For oversized rolls, import horizontally and rotate 90° inside Studio. Desktop tests covered software-generated files and mock calibration grids. Studio can separate black into color inks again. K isolation, white uniformity, translucent gradients, calibration accuracy and roll output remain unverified. Test a small sample before production.
