# Goodstein Idle · 古德斯坦放置

[开始演算](https://anchen0823.github.io/GoodsteinIdle/)

从 4 出发，每一步把遗传进位制中的进制加一，再减去 1。开头是 4 → 26 → 41 → 60 → 83 → 109。自然数一路增长，背后的序数却在倒数。

## 第一章 · 有限的尽头

- 点击「执行下一步」或按空格键启动。进制到达 23 时，研究「结构分析」，看看前 21 步中什么在变小。
- 利用算力升级设备，用洞察研究有限归纳法和一阶折叠。最后启动指数引擎，消掉四亿多个一阶项。
- 12 种可重复升级、8 个定理节点、6 个自动化开关、10 个里程碑、20 个成就。数学手册可以交互试算前 21 步。
- 归零后保留定理与进度，开放以 5 为起点的第二章试算。试玩到三阶借位及清理低阶项为止。
- 存档只在浏览器本地。离线时间不设上限，遇到需确认的发现时将未使用的时间存入储备。清理站点数据或更换设备前请导出 JSON。
- 首次过关的节奏目标为 25 至 40 分钟。实际用时受点击、升级选择与离开时间影响。

## 数学与验证

第一步后始终可以写成 `ab² + cb + d`。引擎以精确的进制和系数定位状态，进入末段后以 `b + 1 = 3·2^e` 存储进制，指数每次增加折叠宽度。等效步数为终止进制减 2，即 `3·2^402653211 − 3`。

- [数列运算](src/core/math.ts) 区分 BigInt、精确符号式和界面上的近似读数。算力使用浮点数，洞察按整数精确求和。
- [对拍测试](tests/math.test.ts) 使用独立的递归遗传进制解释器核对前 20,000 步及抽样位置，逐步检查小规模折叠。
- [Lean 证明](public/proofs/Folds.lean) 仅依赖 Lean 4.36.0 标准库，覆盖首步、三位借位规则、有限项与两级折叠、从 4 归零的路径及长度。证明范围不包括网页实现和所有起点的一般定理。

## 本地运行

需要 Node.js 24 与 npm。Lean 仅用于额外检查证明。

```sh
npm ci
npm run dev
npm test
npm run simulate
npm run proof
npm run build
npm run preview
```

推送到 main 后，[GitHub Actions](.github/workflows/pages.yml) 执行测试、类型检查和构建，将 dist 发布到 GitHub Pages。部署使用相对资源路径。游戏没有账号、外部 API 或遥测。

## 美术与字体

山湖背景由内置图像生成工具绘制，见[横屏与竖屏创作说明](docs/Artwork.md)。星盘、徽章和动态星屑由 SVG、CSS 与 Canvas 绘制。界面图标来自 [Lucide](https://lucide.dev)。字体使用 Cormorant Garamond、STIX Two Text 和 Noto Serif SC 的标题字子集，授权文件在 [public/fonts](public/fonts)。
