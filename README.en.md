<p align="center"><img src="installer/branding/ZZXLAB-wordmark.png" alt="ZZXlab" width="360"></p>

# AnkerMake PhotoHub

[简体中文](README.md) · **English**

**Create images, organize layered print techniques, and prepare UV prints on the same AnkerMake canvas.**

PhotoHub is an unofficial Windows plugin. It adds image editing, layered PSD import, contour tools, per-layer ink-channel testing, oversized-image printing optimizations, and local AI relief or stroke-texture generation while retaining the host's account and printing workflow.

**0.8.8.16 Languages Public Beta · No physical print tests** · **Windows 10/11 x64** · **AnkerMake Studio 5.2.1 or 5.1.3** · **Editor 1.26.02 or 1.25.04**

[Download the Windows installer](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/download/v0.8.8.16/ZZXlab-AnkerMake-PhotoHub-0.8.8.16-Languages-Win10-Win11-x64-Setup.exe) · [Release page](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.8.8.16) · [Test results](docs/RELEASE-0.8.8.16.md) · [Setup](#download-install-and-update)

> **No physical print was made with this build.** Testing sent no job to a printer and used no ink. Studio may separate black again, so **a K-only setting cannot guarantee that the printer will use black ink alone**. Midtone white coverage, translucent fades, long-roll output and camera correction accuracy still require physical testing. Try a small sample first.

**PhotoHub now supports 13 interface languages.** It follows Studio by default. To use a different language for the plugin, open a design in regular editing mode, select the globe in the top toolbar and choose a language. Select **Follow Studio** to switch back. PhotoHub saves this preference locally and leaves Studio’s language unchanged.

Choose from Simplified Chinese, Traditional Chinese, English, German, Japanese, Korean, French, Italian, Spanish, Arabic, Russian, Thai and Brazilian Portuguese. The setup wizard has its own language selector. Some diagnostics may still appear in Chinese. Native speakers have yet to review all translations.

This release retains the PSD layer-order fix from 0.8.8.15. In Studio 5.2.1, PhotoHub checks whether merging layers during print preparation could discard individual ink settings. Studio 5.1.3 keeps its previous ink workflow.

> All public releases are test builds. They may contain many bugs and have no guaranteed update or fix schedule. Back up designs and test copies before production use.

## What you can do

| Workflow | Features |
| --- | --- |
| Edit images on the canvas | New images, brushes, eraser, magic wand, rectangle/ellipse/lasso selections, feathering, masks, clone/sample repair, gradients, levels, curves and basic filters |
| Bring PSD layers into print preparation | Pixel layers retain position, opacity and order; assign techniques and ink channels independently |
| Combine layered techniques | Overlap mode, top-surface mode and a semi-transparent-pixel ignore option |
| Test individual ink channels | Select C, M, Y and K independently per layer, adjust percentages and export five grayscale plates for inspection |
| Work with contours | Boundary detection, image-to-contour conversion, node editing, drawing, simplification and smoothing |
| Prepare oversized roll images | Retain the original source pixels; choose the original printing path for ordinary images or the optimized path for oversized images |
| Generate relief locally | Bundled CPU models for AI Depth and AI Stroke Texture, chosen one at a time; four traditional modes remain available |
| Correct camera photos | Save separate dot-grid profiles for the large and mini plates |
| Use familiar menus | Top, left-side and native context-menu extensions in ordinary editing mode |

Since 0.8.8.15, **PSD layer order** is preserved for new imports, including layers inside groups. If a background obscures the artwork in an older design, back it up and reimport the original PSD. PhotoHub leaves existing projects in their saved order. Use 8-bit RGB or grayscale pixel layers. Text, smart objects and complex effects may require rasterization.

Sample repair uses pixels from your image. AI depth estimates relative depth. See the [complete feature inventory and limitations (Chinese)](docs/FEATURES.md).

## Ink controls in Studio 5.2.1

For flat designs, PhotoHub adjusts color data and the white and varnish masks. If layers in a group have conflicting ink settings, or a plate overlap could erase the underlying color, print preparation stops with a message. Ungroup the layers or assign a plate to each overlapping layer as requested.

- To inspect a separate black plate, assign a plate to each printable layer. Select **File → Export five ink plates…** to export a five-page grayscale TIFF in C, M, Y, K, W order.
- If you accept that Studio may add CMY to black, open **Ink mode** and select **Allow Studio to re-separate K for this project (may add color inks)**. This choice applies only to the current project. Keep the separate plates if you require pure K.

The [local 30-patch test](docs/LOCAL-INK-EXPORT.md) used the Studio 5.2.1 color engine to produce a 1452 × 1920 six-channel PRN file. Every unselected channel was zero in each test patch. This check covers the local file only. It cannot establish which inks the printer will actually use.

Earlier roll samples showed CMY and white steps. Semi-transparent fades were still visibly uneven. These results come from [earlier versions](docs/RELEASE-0.8.8.12.md#english-test-results) and have yet to be reproduced on this build.

## Camera photo correction

In **Window → Camera calibration…**, select the large or mini plate and create a dot grid at the measured size. Crop a straight-on photo to the calibration area with every dot visible. Keep the same framing, camera position, resolution and material height when applying the correction. Each plate has its own saved profile.

Only the photo inside the grid is corrected. The outer margin is transparent. This leaves the live camera feed and firmware unchanged. Tests used synthetic grids. Physical accuracy on both plates remains unverified. See the [0.8.8.14 calibration notes](docs/RELEASE-0.8.8.14.md).

## Preparing long-roll images

**Import the original image horizontally, then rotate it 90° inside AnkerMake Studio.** Check the final print width, roll length, proportions and orientation. In the arrow menu beside the black Print button, select **Optimized for oversized images**, then follow the host's print preparation workflow.

Do not rotate the image vertically in another editor before importing it. Direct vertical oversized import remains unreliable in this public version. Flat printing does not require generating a relief map.

**Historical print result** — On November 30, 2026, a user confirmed a completed flat print of *Along the River During the Qingming Festival* at approximately **8 metres long × 300 mm wide** using horizontal import and rotation inside Studio. That result covers the earlier flat print only. Long-roll and relief output remain unverified on 0.8.8.16.

The tiled flat preview is improved but is still bounded by graphics memory and is not a 1:1 display of every original pixel. Historical automated checks and physical printing results are described separately in the [verification record](docs/verification-0.8.7.4.md).

## Download, install and update

Use the single EXE from the [0.8.8.16 public beta release](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/tag/v0.8.8.16).

[`ZZXlab-AnkerMake-PhotoHub-0.8.8.16-Languages-Win10-Win11-x64-Setup.exe`](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/releases/download/v0.8.8.16/ZZXlab-AnkerMake-PhotoHub-0.8.8.16-Languages-Win10-Win11-x64-Setup.exe)

You can verify the download against the [installer SHA256](docs/public-release.json).

The installer checks Studio, its matching color engine and the editor files. Other host or editor versions, ARM64 and 32-bit Windows are unsupported. Individual Windows builds have not all been tested.

1. Obtain the UV edition of Studio from the [official download page](https://www.eufymake.com/eufymake-studio). Check the installed Studio and editor versions against the requirements above; the official download may change over time. Do not force an unsupported version.
2. Wait for printing to finish, save the design, make a backup, and fully exit Studio.
3. For a clean installation, uninstall PhotoHub through Windows Settings first. Run the EXE, select the wizard language and choose your Studio installation folder when prompted. First-time users can run the EXE directly.
4. Start **AnkerMake + PhotoHub** from the desktop shortcut, using the yellow-and-blue original ZZXlab logo with a lowercase **b**.
5. Use a design copy to check editing, PSD layers, techniques and ink settings before preparing a print.

The installer includes the required runtime and two AI models. End users do not need Python, Node.js, ComfyUI, a separate image editor, or a source build. It does not include Studio, host DLLs, ICC profiles, accounts or sample PSD files. The embedded editor is obtained/updated by Studio, not downloaded from this repository. A host update may require a new compatibility release.

For step-by-step setup, editor version checks and troubleshooting, see the [installation and upgrade guide (Chinese)](docs/新手安装与升级教程.md).

## Uninstall

After printing finishes, save designs and exit Studio. Open **Windows Settings → Apps → Installed apps** (Windows 11) or **Apps & features** (Windows 10). Find **ZZXlab · AnkerMake PhotoHub** and uninstall. If you created Start menu shortcuts, you can also choose **ZZXlab → Uninstall PhotoHub**. This entry uses the setup wizard’s language.

The uninstaller verifies and restores host files managed by the plugin and keeps designs and generated results. If it reports changed files, retain the message and report it instead of deleting host directories manually. Historical installers have different removal procedures; use their matching instructions.

## Project status, source and support

[Issues](https://github.com/ZZXYWQ/AnkerMake-PhotoHub/issues) · [Security policy](SECURITY.md) · [Testing](docs/TESTING.md) · [Building](docs/BUILDING.md) · [License scope and algorithm attribution](docs/OVERSIZED-ALGORITHM-NOTICE.md) · [Third-party sources](docs/ATTRIBUTION.md)

Do not publish passwords, tokens, device serial numbers, private designs or raw network captures. A green CI check means the listed automated checks passed; it is not hardware certification, universal compatibility or a security guarantee.
