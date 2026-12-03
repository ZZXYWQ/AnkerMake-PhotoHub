## 0.8.8.12 SmoothFade 实测结果

**半透明仍是实验功能，目前实物效果不够理想。** 本次重做的是逐层墨量进入打印数据的过程，以及普通半透明的彩墨和白底处理。

| 项目 | 实测结果 |
| --- | --- |
| 旧版墨量比例 | 早期 0.8.8 测试构建（包括 0.8.8.4）存在打印路径缺陷。每块能保存不同百分比，卷轴实打却可得到相同深浅。旧版这些设置不能可靠控制实际输出。 |
| CMY 和白墨 | 重做过程中，卷轴色阶样张已看到 C、M、Y 的深浅变化，W 也随设置逐渐减少。中间档曾出现明显颗粒。此次 .12 未重新打印整张五路 55 格。 |
| 纯黑与光油 | K 单路百分比在卷轴上能否始终排除青墨尚未通过实物验证。卷轴样张关闭光油，不能据此判断光油比例。 |
| 迷你平台半透明 | .12 将连续彩色和透明度送入原版分色，白墨底单独渐隐。W100 标志小样已完成打印，设备记录 2 分 57 秒。实物的短渐变不易分辨，长渐变光谱样张已制作，尚无实打结果。 |
| 最终喷点数据 | 在这张标志的淡端，旧有规则网格对应的彩墨变化占比从约 51% 降到 0.37%。最淡区域白墨为零、彩墨仍有输出。中间调仍由离散墨点形成，纯白渐隐在本机测试的 30% 及以下可完全消失。百分比不能直接换算为材料透光率。 |

旋转和 UV DTF 半透明尚缺本版实物对照。插件界面仅中文。所有版本均为公开测试版，可能有较多 Bug，没有固定修复时间。

## English test results

**Semi-transparency is experimental. The physical result is still inconclusive and not yet satisfactory.** Early 0.8.8 builds, including 0.8.8.4, could save different layer percentages yet print identical patches on the roll. The print path has been reworked. Roll samples during development showed distinct CMY steps and decreasing white coverage. Midtones could look grainy. Pure K without cyan remains unconfirmed, and gloss was disabled. The full 55-patch roll chart was not repeated on .12.

A W100 logo completed on the E1 mini flatbed in 2 min 57 s. Its short fade made the improvement hard to judge. The longer spectrum target awaits a physical print. In the native raster, the faint region retained color with zero white, and the periodic grid was substantially reduced. A white-only fade could disappear at or below 30% in the test ramp. Rotary and UV DTF results still need physical evaluation. The UI is Chinese only. This public beta has no guaranteed fix schedule.
