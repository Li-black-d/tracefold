# TraceFold

[English](README.en.md) · [下载源码和演示](https://github.com/Li-black-d/tracefold/archive/refs/heads/master.zip) · [核心实现](simplify.js) · [BSD-2-Clause](LICENSE)

TraceFold 是 Vladimir Agafonkin 的 [Simplify.js](https://github.com/mourner/simplify-js) 的开源 Fork，用来减少二维折线上的点数。它保留了原来的调用方式，把递归改为迭代，解决了某些长轨迹导致 JavaScript 调用栈溢出的问题。

![河谷示例中，绿色原始轨迹包含 1,024 个点，橙色折线保留 21 个点](demo/preview.png)

**离线体验**　解压下载的 ZIP，双击 `demo/index.html`。拖动容差滑块，点击图例单独查看原始轨迹或简化结果，也可以下载结果 JSON。三条示例轨迹均为模拟数据，页面在本地运行。

## 使用

在仓库根目录运行 Node.js，或在浏览器中通过 `<script src="simplify.js"></script>` 加载同一个函数。无需安装依赖。

```js
const simplify = require('./simplify.js');
const points = [{x: 0, y: 0}, {x: 1, y: 0.1}, {x: 2, y: 0}];
const line = simplify(points, 0.5, true);
// [points[0], points[2]]
```

`simplify(points, tolerance = 1, highestQuality = false)` 接收一组带有数值坐标 `x`、`y` 的对象。返回的点按输入顺序排列，保留原对象及其附加字段。

- 容差与输入坐标使用相同单位。直接传入经纬度时，单位是度。
- 默认先按径向距离筛选，再用 Ramer–Douglas–Peucker 算法简化。高质量模式跳过第一步。
- CommonJS、AMD、浏览器、Web Worker 入口和 [TypeScript 声明](index.d.ts) 均保留。

## 为什么改写递归

每次分割都靠近端点时，递归深度会随点数增长。用 `{x: i, y: i % 2}` 生成 20,000 个点，容差设为 0.5，在 Windows x64、Node.js 24.24.0 上得到以下结果。不同运行环境的调用栈上限会有差异。

| 实现 | 默认模式 | 高质量模式 |
| --- | --- | --- |
| [上游 0777f8a](https://github.com/mourner/simplify-js/tree/0777f8ac6f81b15239a4dc80b6d83f956b1b7110) | 调用栈溢出 | 调用栈溢出 |
| TraceFold | 按原顺序保留全部 20,000 个点 | 按原顺序保留全部 20,000 个点 |

这条锯齿线的每个拐点都需要保留。测试检查每个位置的对象引用，仅比较输出长度会漏掉顺序错误。

TraceFold 每次先处理较短的子段，把较长的子段留到之后。每多暂存一段，当前处理的跨度至少减半，因此最多只需暂存 O(log n) 个区间。位图每个点占 1 位，最后按输入顺序读取。每条线段的方向和长度平方也只计算一次。

**限制**　最坏情况下，距离计算仍需 O(n²) 时间。位图、预筛选和输出的总空间上界为 O(n)。长轨迹仍可能占用主线程。

## 复现

建议在 Node.js 24 和 Git 环境下运行。ZIP 包可运行 `npm test`。对照测试和基准测试从提交历史读取指定版本，需要完整克隆。

```sh
git clone https://github.com/Li-black-d/tracefold.git
cd tracefold
npm test
npm run compare
npm run bench -- --stress
```

| 命令 | 检查内容 |
| --- | --- |
| `npm test` | 10 项测试，覆盖原版样例、等距点、重复端点、模块导出和长锯齿线 |
| `npm run compare` | 上游样本和 1,000 条固定种子生成的轨迹，各跑 8 种容差、2 种模式。16,016 组输出的点数、顺序和对象引用均与上游一致 |
| `npm run bench` | 对 1,118 点的上游样本预热后，交替测量两种实现，每组调用 100 次，报告 9 组耗时的中位数 |
| `npm run bench -- --stress` | 额外对两种实现运行上表中的 20,000 点用例 |

## 来源与许可

原始算法实现、接口、样例和类型声明来自 [Simplify.js](https://github.com/mourner/simplify-js)，版权归 Vladimir Agafonkin 所有，沿用 [BSD-2-Clause 许可](LICENSE)。相关工作包括[问题 #23](https://github.com/mourner/simplify-js/issues/23)、[上游早期的迭代实现](https://github.com/mourner/simplify-js/blob/e637a16b921f0616cea4c3634ecc005e1e588821/simplify.js)和 [hishamsal 提出的另一种解法 #50](https://github.com/mourner/simplify-js/pull/50)。

本分支的改动见[迭代实现及测试](https://github.com/Li-black-d/tracefold/commit/1b4486d2772613b112721f411a97863841e0d3d2)和[交互演示](demo/)。
