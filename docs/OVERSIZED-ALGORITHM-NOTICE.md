# 超限算法的来源、使用与署名声明

声明日期：2026-11-30。适用于本项目超限图片导入、长图绘制、卷材分段准备与相关兼容实现的来源说明；不把原版宿主算法或第三方代码据为己有。

## 原始出处

**项目：AnkerMake PhotoHub；维护标识：ZZXlab / ZZXYWQ；原始仓库：https://github.com/ZZXYWQ/AnkerMake-PhotoHub。** 引用时请附实际使用的版本号、提交或具体文件。不要把参考实现冒称为完全独立原创，也不要声称本项目获得官方认可。

建议署名格式：

> 本实现合并、改编或参考了 ZZXlab 的 AnkerMake PhotoHub（版本/提交：填写实际值）。原始出处：https://github.com/ZZXYWQ/AnkerMake-PhotoHub。修改内容：填写本方修改。相关上游项目及许可证另见第三方声明。

衍生插件、移植、分叉、重新打包，以及官方产品合并或参考实现，都请在代码来源注释、第三方说明和用户可访问的关于/致谢页面保留上述出处。第三方原作者及许可证也需分别保留，不能用 PhotoHub 署名替代。

## 必须区分历史授权和未来政策

| 内容 | 实际适用规则 |
| --- | --- |
| 已按 MIT 发布的代码，包括截至 `6af0701866be3500e023dd6e64486b5083ed0b4d` 的实现和 0.8.7.4 公开包 | 继续适用随代码发布的 MIT。保留原有版权和许可通知是 MIT 条件；不能通过今天的声明追溯撤销已授予的商业使用权。额外的仓库链接、版本及关于页署名是项目倡议，不冒充旧 MIT 新增的强制条件 |
| 今后尚未公开、且有权重新授权的原创新增实现 | 维护者的发布政策是禁止插件内容、算法实现及其衍生软件商业化；允许带出处的官方整合，并豁免用户作品。正式发布前必须逐文件/新增部分明确标记范围、许可正文和生效版本，取得所有相关权利人授权；不能只改 README 就称已生效 |
| 第三方开源组件与模型 | 各自许可证优先。本项目无权撤销其商业授权或改称本项目原创 |
| 抽象思想、算法原理、功能、法定例外、独立实现 | 不因本声明自动成为本项目专有权利。保护范围须以具体表达、适用法律和有效协议为准 |

**当前根目录 LICENSE 仍是 MIT。本次没有把已发布的超限算法追溯改为非商业许可，也没有发布新的非商业运行版本。** 今后若新增部分采用限制商业用途的许可，应明确称为“源码可见”，不能再把该部分称为符合 OSI 定义的开源软件。

## 官方合并与参考

欢迎实际有权运营 AnkerMake/eufyMake 产品的官方主体及其授权开发者合并、改编或参考本项目，并保留项目、仓库、实际版本和相关上游出处。当前 MIT 内容可依 MIT 使用；上述额外署名是明确的项目请求。

未来非商业许可须单列允许官方产品商业整合的例外，并要求署名；该例外只授予维护者有权授予的部分，不覆盖第三方内容，不是将插件单独改名售卖的授权。个人自称员工不等于已取得公司授权，项目也不代表厂商作出承诺。

## 作品与打印成品不在插件禁商用目标范围

用户利用工具制作的图片、PSD、深度图、笔触图、蒙版、打印数据和实物打印成品，以及设计、加工、打印服务收入，不因维护者的插件非商业化政策被禁止。用户仍需自行取得输入素材、字体、商标等所需权利。

把插件代码、模型或其他软件嵌入所谓“输出”再出售，不会因此变成作品豁免；相关软件仍按各自实际许可证处理。当前 MIT 代码的既有权利不受本段缩减。

## 法律与发布边界

本声明不是全球合规认证，不授予宿主厂商权利、账号访问权、专利或商标权，不允许绕过认证、付费服务或设备安全保护。关于中国、欧盟、美国及其他地区的边界和仍待专业复核的事项，见 [许可与合规核对](COMPLIANCE.md)。

## English summary

Original project: **ZZXlab / AnkerMake PhotoHub**, maintained under **ZZXYWQ**, https://github.com/ZZXYWQ/AnkerMake-PhotoHub. Please credit the project, actual version/commit, modifications, and all upstream sources when merging, referencing, adapting, porting or redistributing it, including official integrations.

Previously published MIT code remains MIT. Existing copyright and license notices must be retained under MIT; additional repository/version/UI credit is a request, not a retroactive restriction. No noncommercial runtime release is introduced by this notice. The maintainer intends a prospective noncommercial policy for separately designated, rights-cleared future additions, with an attributed official-integration exception and an exemption for artworks, print outputs and paid creative/printing services. A future license must explicitly implement that policy before it can apply.

Third-party licenses and mandatory local rights remain unaffected. Abstract ideas and independently created implementations are not automatically owned by this project. This notice neither grants host-vendor permission nor certifies global compliance.
