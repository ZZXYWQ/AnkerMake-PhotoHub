# 第三方来源与许可证

本清单区分插件运行依赖、模型和开发工具。相关版权属于各原作者；完整许可应随其实际分发内容保留。当前安装包不包含独立 PhotoCraft、Photoshop、GIMP 或 Inkscape 程序；“PS 式编辑”是功能描述，不表示使用了 Photoshop 源码。

| 组件 | 版本/用途 | 原始来源 | 许可与随包位置 |
| --- | --- | --- | --- |
| ag-psd | 31.0.3，PSD 解析 | https://github.com/Agamnentzar/ag-psd | MIT；THIRD-PARTY-NOTICES.txt，保留 Agamnentzar 版权 |
| base64-js | 1.5.1，PSD 依赖 | https://github.com/beatgammit/base64-js | MIT；THIRD-PARTY-NOTICES.txt |
| pako | 2.1.0，PSD 压缩依赖 | https://github.com/nodeca/pako | MIT/Zlib 等原始通知；THIRD-PARTY-NOTICES.txt |
| MinHook | 1.3.4，原生挂钩 | https://github.com/TsudaKageyu/minhook | BSD-2-Clause；native/vendor/minhook-1.3.4/LICENSE.txt；安装包 native/MinHook-LICENSE.txt |
| Python | 构建记录 3.12.10；运行组件 | https://www.python.org/ | Python/PSF 及包含的原始许可；licenses/Python.txt |
| Pillow | requirements-build.txt 固定 13.0.0 | https://github.com/python-pillow/Pillow | HPND 等；licenses/Pillow/ |
| NumPy | 固定 2.5.5 | https://github.com/numpy/numpy | BSD-3-Clause 及第三方条款；licenses/NumPy-LICENSE.txt |
| ONNX Runtime CPU | 固定 1.31.0 | https://github.com/microsoft/onnxruntime | MIT 及第三方条款；licenses/ONNXRuntime-LICENSE.txt、ONNXRuntime-ThirdPartyNotices.txt |
| PyInstaller | 固定 6.22.3，打包和运行引导器 | https://github.com/pyinstaller/pyinstaller | GPL 与其打包/引导器例外；licenses/PyInstaller/；不能删除例外正文 |
| Depth Anything V2 Small | AI 相对深度；转换为 ONNX | https://github.com/DepthAnything/Depth-Anything-V2 | Small 为 Apache-2.0；模型目录含原始 LICENSE、来源和转换记录 |
| TEED | AI 笔触/边缘；转换为 ONNX | https://github.com/xavysp/TEED | MIT，Xavier Soria Poma；模型目录含原始 LICENSE、来源和转换记录 |
| esbuild | 0.28.2，开发构建工具 | https://github.com/evanw/esbuild | MIT；见开发依赖，不是额外安装前提 |
| Playwright | 1.58.2，自动测试工具 | https://github.com/microsoft/playwright | Apache-2.0；测试浏览器仅用于开发/CI |
| Node.js | 开发构建/测试工具 | https://nodejs.org/ | MIT 及其第三方许可；不要求终端用户安装 |
| Zig | 构建记录 0.17.0，原生编译 | https://ziglang.org/ | MIT 及所用工具链/运行库各自条款；不是宿主 SDK 授权 |
| Inno Setup | 6.7.4，安装器 | https://jrsoftware.org/isinfo.php | Inno Setup License；保留安装器已有版权/网站信息，原作者 Jordan Russell、Martijn Laan |

版本来自当前源码锁文件、构建声明和既有构建记录，不表示每个历史 EXE 都包含同一版本。重新构建需核对实际 wheel、模型、工具链及它们的传递依赖；这不是完整 SBOM 或法律认证。

## 模型来源记录

- 深度模型：官方 [Depth-Anything-V2-Small-hf](https://huggingface.co/depth-anything/Depth-Anything-V2-Small-hf)，修订 `5426e4f0f36572d16453bbda7a8389317b1bef99`；ONNX SHA256 `e5aa5f7aeb50f00ff3bd2e9d09bbf6f3395fff9ebc2d994303d1294b042f2207`。
- 笔触模型：TEED 修订 `40fa4b1391dc6424f88989d0ca75d5b592c8681d`，`checkpoints/BIPED/5/5_model.pth`；ONNX SHA256 `20abca03c5eba9545633d032c88d7c8f20fd6d55ed85f2f2730482a97c78e6c3`。
- 深度模型放在安装载荷 `models/depth/`，笔触模型放在 `models/strokes/`。两个目录分别保存自己的来源、校验值、许可和转换说明。
- 这里只使用 Small；Depth Anything V2 的其他模型采用不同许可，不能不核对许可证就替换。转换不改变上游权利归属。

## 原版软件与品牌

AnkerMake/eufyMake、原版编辑器、分色 DLL、ICC 和账号服务归各自权利人，本仓库不分发原版程序或测试私有素材。兼容标识不等于本项目拥有原版源码或商标。

ZZXlab 字标来自项目维护者提供的原始 logo。衍生软件须保留代码来源，并避免用原品牌使人误认为官方发行；署名不是商标授权。

合并、参考、衍生产品和未来许可政策的范围见 [超限算法声明](OVERSIZED-ALGORITHM-NOTICE.md)。
