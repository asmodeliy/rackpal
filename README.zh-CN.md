<h1 align="center"><img src="site/icon.svg" width="56" height="56" alt="" valign="middle">&nbsp; Rackpal</h1>

<p align="center">
  <a href="https://github.com/asmodeliy/rackpal/actions/workflows/ci.yml"><img src="https://github.com/asmodeliy/rackpal/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Android-8%2B-3ddc84?logo=android&logoColor=white" alt="Android 8+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a>
</p>

<p align="center"><a href="README.md">English</a> · 简体中文 · <a href="README.ko.md">한국어</a></p>

<h2 align="center">上次练了多重，一看就知道。</h2>

<p align="center">一款安卓健身记录应用。不需要账号，没有服务器，没有信号也能用。</p>

<h3 align="center"><a href="https://asmodeliy.github.io/rackpal/zh/">在浏览器中试用</a> · <a href="https://github.com/asmodeliy/rackpal/releases/latest">下载 APK</a> · <a href="docs/demo.mp4">观看视频（31 秒）</a></h3>

<p align="center"><a href="docs/demo.mp4"><img src="docs/demo.webp" width="880" alt="Rackpal 演示：记录一组、每周训练量、两部手机并排"></a></p>

## 功能

<table>
<tr>
<td width="50%" valign="top">

### 上次、今天、下一步

每个动作先显示上次的各组、今天的目标，以及杠铃单侧要装的片。用最大重量至少完成两组、每组都做满次数并且还有余力，才会建议下一个重量。完成一组后自动开始休息计时。

</td>
<td width="50%"><img src="docs/set.webp" width="100%" alt="卧推从 225 磅加到 230 磅，完成一组后开始休息计时"></td>
</tr>
<tr>
<td width="50%" valign="top">

### 给新手的说明

58 个动作都配有插图，并说明怎么准备、怎么做、要注意什么、第一次用多重。还有一页入门说明，讲清组数、次数、热身和休息。

</td>
<td width="50%"><img src="docs/howto.webp" width="100%" alt="卧推的动作说明：插图和准备姿势"></td>
</tr>
<tr>
<td width="50%" valign="top">

### 按肌群统计每周组数

对照目标范围，显示本周已完成和计划中的组数。人体图标出还不够的肌群。

</td>
<td width="50%"><img src="docs/muscles.webp" width="100%" alt="正面和背面人体图，以及每个肌群的每周组数"></td>
</tr>
<tr>
<td width="50%" valign="top">

### 按你的条件排计划

选择目标、每周天数和器械，应用按固定规则（不是 AI）排出一周计划，每一项都能改。

</td>
<td width="50%"><img src="docs/routine.webp" width="100%" alt="周一到周日的训练计划"></td>
</tr>
<tr>
<td width="50%" valign="top">

### 有搭档时，两部手机可以配对

一个人就能正常使用。如果有人和你一起练，两部手机可以用蓝牙配对：一部显示四位配对码，另一部输入。双方能看到对方的动作、重量和休息时间，也可以请求保护。代码在 [`src/partner/`](src/partner/)。

</td>
<td width="50%"><img src="docs/partner.webp" width="100%" alt="两部手机配对，其中一部显示 Sam 需要保护"></td>
</tr>
</table>

## 其他功能

- 用内置的 USDA 食物数据记录饮食，还可以记录体重和进度照片。
- 支持中文、英文、韩文、日文、西班牙文、法文、德文和葡萄牙文，可用公斤或磅。
- 全部数据可以导出为一个文件，也可以再导入。
- 可选的 AI 教练，使用你自己的 Gemini、OpenAI、Anthropic 或兼容服务的 API 密钥。密钥保存在手机的安全存储中，只有在你提问时才会发送数据。

## 难点

**两部手机，没有服务器。** 一部手机作为低功耗蓝牙外设广播，另一部连接它。数据包可能只有 20 字节，所以每条消息是一行 JSON，切块发送，再在换行符处拼回（[`frame.js`](src/partner/frame.js)）。

**时钟不一致。** 两部手机的时间很少完全相同。应用发送的是剩余休息秒数，而不是结束时刻，由对方用自己的时钟倒数（[`link.js`](src/partner/link.js)）。

**来自另一部手机的数据。** 收到的内容一律视为不可信：文本截断长度，数字检查范围，未知的值直接丢弃。

**不丢记录。** 所有数据是一个 JSON 文档。保存时先写临时文件，再改名覆盖旧文件。如果文件存在却读不出来，应用会明确提示，而不是从空记录开始（[`native.js`](src/services/native.js)）。

## 运行

需要 Node 24 或更新版本。

```bash
npm ci
```

```bash
npm run demo
```

在 http://127.0.0.1:8056 打开项目页面和浏览器演示。双手机部分用的是真实的搭档代码，只是把蓝牙换成了浏览器通道。

构建安卓应用还需要 JDK 21 和 Android SDK。APK 生成在 `android/app/build/outputs/apk/debug/`。

```bash
npm run apk
```

## 测试

`npm test` 覆盖计算、翻译和搭档连接，包括断线和错误输入。

`npm run ui-check` 用无头 Chrome 打开每个界面，覆盖 8 种语言、两种单位和两种宽度。出现溢出、文字截断、缺少翻译、对比度过低、触摸区域过小或页面错误时即失败。

## 目录

```
src/core/      计算、计划起草、数据格式
src/partner/   蓝牙传输、数据包、连接协议
src/services/  文件、通知、食物搜索、AI 服务
src/ui/        界面
src/i18n/      8 种语言的文案
www/           页面、样式、插图、食物数据
site/          三种语言的项目页面
tools/         演示、界面检查、数据生成
```

用原生 JavaScript 编写，没有 UI 框架，由 esbuild 打包，再用 Capacitor 封装成手机应用。

## 状态

这是个人项目，没有上架任何应用商店。搭档连接通过了测试，也能在演示中运行，但还没有在两部真机上确认过。iOS 工程只用于模拟器构建。

## 许可

代码采用 [MIT](LICENSE)。动作插图为 CC BY-SA 4.0，食物数据属于公有领域。详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
