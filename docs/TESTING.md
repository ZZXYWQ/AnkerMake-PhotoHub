# 测试

## 可自动执行，无打印机

```sh
npm ci
npx playwright install --with-deps chromium
python scripts/check-public-docs.py
npm test
python -m unittest discover -s tests -p test_cdp_loader.py
cc -O2 native/test_layer_policy.c -o layer-policy-test
./layer-policy-test
```

完整 Python 离线回归先安装 `Pillow==13.0.0` 和 `numpy==2.5.5`，再运行 `python scripts/test-offline.py`。该入口只选择合成协议、原图导入、连续面/纹路和 AI 拼接回归，不加载真实宿主或打印机，不把模型替身测试当作真实模型推理验证。需要私有原版夹具、打包 EXE 或真实模型的集成检查不进入默认自动测试。

CI 在 Ubuntu 24.04 和 Windows Server 2022 上执行源码及浏览器检查；便携 C 策略检查在 Linux 编译。Windows CI 不是 Windows 10/11 所有构建或真实宿主的验收证据。

npm test 中也有使用 Chromium 的面板测试，因此必须先安装测试浏览器。Linux CI 使用上面的 --with-deps 命令；Windows 可运行 npx playwright install chromium，然后 npm test 和 npm run test:browser。这是开发者测试依赖，安装 EXE 的用户无需安装。Windows 中也可运行编译后的 `.exe`。

协议测试使用临时合成回环服务，墨路/轮廓单元测试使用合成像素。打包测试使用隔离目录及不存在的宿主路径，不连接用户设备。

## 0.8.8.12 SmoothFade 实测

迷你平台完成一张 W100 标志小样。短渐变难以判断改善幅度，较长光谱图尚待实打。卷轴 CMY、白墨与纯 K 的验证范围见[实测结果](RELEASE-0.8.8.12.md)。

## 历史 0.8.7.4 FlatPreviewFix 验证

该版适配 Studio 5.1.3 / 编辑器 1.25.04。该版平面预览记录见 [0.8.7.4 验证](verification-0.8.7.4.md)；继承功能范围见 [0.8.7 记录](verification-0.8.7-localmodesfix.json) 与 [逐项功能状态](FEATURES.md)。四种传统本机方式已在已安装桥接器实际生成；两种 AI 已做完整长图 CPU 输出检查。像素/轮廓/CMYK/预览及打印路由有回归夹具，本轮未实际打印。系统为 Windows 10/11 x64 目标范围，本机 Windows 11 实测不等同所有构建均通过。

## 历史 0.7.0 / StartupFix2 验证记录

Studio 5.1.3 / 编辑器 1.23.02 的图片、轮廓、PSD、保存重开及两条真实本地 RIP 路径结果见 [0.7.0 验证范围](VERIFICATION-0.7.0.md)与 [结构化结果](verification-0.7.0.json)。StartupFix2 仅修复启动，安装、路径及窗口恢复验证见 [启动修复记录](verification-0.7.0-startupfix2.json)；未重新执行整套 RIP 测试，没有实际打印。

## 历史 0.6.1 实际 PSD 离线验证

本节仅记录 Studio 5.0.4 / 编辑器 1.22.03 的旧版结果，不能作为新版宿主适配证据。

已用四个实际 PSD 图层，经版本适配后的原版生成器、原版 tar 卷材旋转和本机原版分色 DLL，生成四份 6 平面、2 位 PRN。720×1440 DPI，每份 6052×22678 点。

对同次分色的原始 PRN 与 PhotoHub 私有筛选副本逐点比较。不同次原版分色可能有随机抖动，不能把跨次输出直接作为保留喷点相等的依据。检查未选通道为零、允许喷点相等、白墨/光油数据相等，以及每个彩色墨路均有非零输出。

结果汇总见 `verification-0.6.1.json`。私有 PSD、PNG、PRN、ICC、原版 DLL 和原始日志未公开。

`native/test_full_rip.c`、`verify_full_rip.c`、`test_native.c` 为人工集成测试辅助代码。它们需要操作者自备精确版本原版 DLL、ICC 和本地测试输入；不会从仓库取得这些专有文件。它们不应自动连接生产宿主或打印设备。原版任务参数、卷材分段缓存和图层策略必须来自相同输入；不能把合成回调测试宣称为完整真实分色测试。
