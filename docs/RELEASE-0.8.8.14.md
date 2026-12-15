# PhotoHub 0.8.8.14 · 内部开发记录（改动随 0.8.8.15 发布）

AnkerMake Studio 5.1.3 / 编辑器 1.25.04 或 1.26.02 / Windows 10、11 x64。保存设计并退出 Studio 后运行单文件 EXE。

新增大板和迷你板点阵照片校正。1.26.02 的彩色、遮罩和打包入口已连接，卷轴实物与纯 K 隔离仍待验证。

- 对当前在线模块检查导出方法，接入失败时撤销已做的替换。打印前提示尚未就绪的顶面、超限和图层墨量设置。
- 在在线编辑器调用原版文件返回流程，检查非正方形 PNG 与 TAR。未上传至设备。五路 55 格工程使用每档 10%、白墨行独立 K100 黑底、光油关闭。纯 K 隔离、白墨均匀性、半透明和超长卷材需实物验收。超长卷材请横向导入后在软件内旋转 90°。
- “窗口 → 相机校准”中选择大板或迷你小板，输入实测宽高，下载 9 × 7 点阵，按输入尺寸打印在白色样片上。正向裁切到标定区域，导入照片并检测。20 个点拟合，43 个点检查误差。相同机位、板型、高度、分辨率和取景下可导出点阵内部的校正照片。外缘透明。仅在当前浏览器本地保存参数，尚未接管机器实时取景或改写固件。仅以合成点阵测试。
- 所有版本均为测试版，可能有较多问题，修复时间不固定。插件界面为中文。

## English

Adds separate large and mini plate camera photo correction. Color, mask and packaging adapters were checked on 1.26.02. Physical roll output and pure K isolation remain unverified. The native file-return test did not transmit a job. Camera correction works on cropped photos only. Use the same framing, material height and resolution. Calibration is stored separately for each plate. The outer margin is transparent. No hardware calibration was performed. Semi-transparency remains experimental. Import long rolls horizontally and rotate 90° inside Studio.
