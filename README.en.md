<p align="center"><img src="installer/branding/ZZXLAB-wordmark.png" alt="ZZXlab" width="360"></p>

# AnkerMake PhotoHub

[简体中文](README.md) · **English**

**Create images, organize layered print techniques, and prepare UV prints on the same AnkerMake canvas.**

PhotoHub is an unofficial Windows plugin. It adds image editing, layered PSD import, contour tools, per-layer ink-channel testing, oversized-image printing optimizations, and local AI relief or stroke-texture generation while retaining the host's account and printing workflow.

**Current public installer: 0.8.8.13 Editor12602 Public Beta** (feature version 0.8.8). Requires **AnkerMake Studio 5.1.3 / editor 1.26.02 / Windows 10 or 11 x64**. Other host/editor versions, ARM64 and 32-bit Windows are unsupported. Not every Windows build has been tested.

Installation, cold start, menus and the process panel were verified. The online print modules have changed. Per-layer ink, process composition, semi-transparency and oversized printing still require end-to-end validation on this editor.

**Semi-transparency is still experimental.** Physical roll samples showed CMY and white steps. Pure K isolation remains unconfirmed. [Test results and earlier bugs](docs/RELEASE-0.8.8.12.md#english-test-results)

> **The plugin UI is currently Chinese only. An English UI is planned for a later release, with no announced date. This English README does not mean the application already has an English interface.**
>
> All public releases are test builds. They may contain many bugs and have no guaranteed update or fix schedule. Back up designs and test copies before production use.

## What you can do

| Workflow | Features |
| --- | --- |
| Edit images on the canvas | New images, brushes, eraser, magic wand, rectangle/ellipse/lasso selections, feathering, masks, clone/sample repair, gradients, levels, curves and basic filters |
| Bring PSD layers into print preparation | Pixel layers retain position, opacity and order; assign techniques and ink channels independently |
| Combine layered techniques | Overlap mode, top-surface mode and a semi-transparent-pixel ignore option |
| Test individual ink channels | Enable C, M, Y and K separately or in combinations per layer; per-layer percentage controls are experimental |
| Work with contours | Boundary detection, image-to-contour conversion, node editing, drawing, simplification and smoothing |
| Prepare oversized roll images | Retain the original source pixels; choose the original printing path for ordinary images or the optimized path for oversized images |
| Generate relief locally | Bundled CPU models for AI Depth and AI Stroke Texture, chosen one at a time; four traditional modes remain available |
| Use familiar menus | Top, left-side and native context-menu extensions in ordinary editing mode |

PSD support mainly covers 8-bit RGB/grayscale pixel layers. Text, smart objects and complex effects may need rasterization. Sample repair is not generative fill; AI depth is relative, not measured geometry. See the [complete feature inventory and limitations (Chinese)](docs/FEATURES.md).

## Long-roll printing: tested workflow

**Import the original image horizontally, then rotate it 90° inside AnkerMake Studio.** Check the final print width, roll length, proportions and orientation. In the arrow menu beside the black Print button, select **超限图片优化算法** (oversized-image optimized algorithm), then follow the host's print preparation workflow.

Do not rotate the image vertically in another editor before importing it. Direct vertical oversized import remains unreliable in this public version. Flat printing does not require generating a relief map.

**User-confirmed physical result:** *Along the River During the Qingming Festival* was flat-printed at approximately **8 metres long × 300 mm wide** using horizontal import and rotation inside Studio. This is a report of that specific completed print, not independent validation of every image, orientation, technique or device. It does not validate relief printing.

The tiled flat preview is improved but is still bounded by graphics memory and is not a 1:1 display of every original pixel. Historical automated checks and physical printing results are described separately in the [verification record](docs/verification-0.8.7.4.md).

## Download, install and update

Download the single EXE from the [0.8.8.13 public beta release](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.8.8.13-editor12602-public-beta):

`ZZXlab-AnkerMake-PhotoHub-0.8.8.13-Editor12602-Win10-Win11-x64-Setup.exe`

1. Obtain the UV edition of Studio from the [official download page](https://www.eufymake.com/eufymake-studio). Check the installed Studio and editor versions against the requirements above; the official download may change over time. Do not force an unsupported version.
2. Wait for printing to finish, save the design, make a backup, and fully exit Studio.
3. For a clean installation, uninstall PhotoHub through Windows Settings first, then run the EXE and follow the Chinese setup wizard. First-time users can run the EXE directly.
4. Start **AnkerMake + PhotoHub** from the desktop shortcut, using the yellow-and-blue original ZZXlab logo with a lowercase **b**.
5. Use a design copy to check editing, PSD layers, techniques and ink settings before preparing a print.

The installer includes the required runtime and two AI models. End users do not need Python, Node.js, ComfyUI, a separate image editor, or a source build. It does not include Studio, host DLLs, ICC profiles, accounts or sample PSD files. The embedded editor is obtained/updated by Studio, not downloaded from this repository. A host update may require a new compatibility release.

For screenshots-free step-by-step setup, editor version checks and troubleshooting, see the [installation and upgrade guide (Chinese)](docs/新手安装与升级教程.md).

## Uninstall

After printing finishes, save designs and exit Studio. Open **Windows Settings → Apps → Installed apps** (Windows 11) or **Apps & features** (Windows 10). Find **ZZXlab · AnkerMake PhotoHub** and uninstall. The Start-menu entry **ZZXlab → 卸载 PhotoHub** also opens the uninstaller.

The uninstaller verifies and restores host files managed by the plugin and keeps designs and generated results. If it reports changed files, retain the message and report it instead of deleting host directories manually. Historical installers have different removal procedures; use their matching instructions.

## Project status, source and support

[Issues](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/issues) · [Security policy](SECURITY.md) · [Testing](docs/TESTING.md) · [Building](docs/BUILDING.md) · [License scope and algorithm attribution](docs/OVERSIZED-ALGORITHM-NOTICE.md) · [Third-party sources](docs/ATTRIBUTION.md)

Do not publish passwords, tokens, device serial numbers, private designs or raw network captures. A green CI check means the listed automated checks passed; it is not hardware certification, universal compatibility or a security guarantee.
