<h1 align="center"><img src="site/icon.svg" width="56" height="56" alt="" valign="middle">&nbsp; Rackpal</h1>

<p align="center">
  <a href="https://github.com/asmodeliy/rackpal/actions/workflows/ci.yml"><img src="https://github.com/asmodeliy/rackpal/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Android-8%2B-3ddc84?logo=android&logoColor=white" alt="Android 8+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a>
</p>

<p align="center">English · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ko.md">한국어</a></p>

<h2 align="center">Know what you lifted last time.</h2>

<p align="center">A gym log for Android. No account, no server, no signal needed.</p>

<h3 align="center"><a href="https://asmodeliy.github.io/rackpal/">Try it in the browser</a> · <a href="https://github.com/asmodeliy/rackpal/releases/latest">Download the APK</a> · <a href="docs/demo.mp4">Watch the video (31 s)</a></h3>

<p align="center"><a href="docs/demo.mp4"><img src="docs/demo.webp" width="880" alt="Rackpal demo: logging a set, weekly volume, and two phones side by side"></a></p>

## Features

<table>
<tr>
<td width="50%" valign="top">

### Last time, today, next

Each exercise opens with last session’s sets, today’s target and the plates for one side of the bar. The next weight is offered only after at least two sets at your top weight, all hitting their reps with one or more in reserve. Finish a set and the rest timer starts.

</td>
<td width="50%"><img src="docs/set.webp" width="100%" alt="Bench press: 225 lb becomes 230 lb, the set is finished and the rest timer runs"></td>
</tr>
<tr>
<td width="50%" valign="top">

### Notes for beginners

All 58 exercises have drawings and notes on how to set up, how to move, what to watch for and how heavy to start. A one-page guide explains sets, reps, warm-up and rest.

</td>
<td width="50%"><img src="docs/howto.webp" width="100%" alt="How to do a bench press: drawings and setup notes"></td>
</tr>
<tr>
<td width="50%" valign="top">

### Weekly sets by muscle

Done and planned sets for the week, against a target range. A body map shows what is behind.

</td>
<td width="50%"><img src="docs/muscles.webp" width="100%" alt="Front and back body map with weekly sets per muscle"></td>
</tr>
<tr>
<td width="50%" valign="top">

### A routine from your answers

Pick a goal, days per week and equipment. Fixed rules draft the week, not an AI, and every line can be edited.

</td>
<td width="50%"><img src="docs/routine.webp" width="100%" alt="Weekly routine from Monday to Sunday"></td>
</tr>
<tr>
<td width="50%" valign="top">

### Two phones, if you have a partner

You use Rackpal on your own. If someone trains with you, the phones pair over Bluetooth: one shows a four-digit code, the other types it in. Each person sees the other’s exercise, weight and rest time, and can ask for a spot. See [`src/partner/`](src/partner/).

</td>
<td width="50%"><img src="docs/partner.webp" width="100%" alt="Two phones pair, then one shows “Sam needs a spot”"></td>
</tr>
</table>

## Also in the app

- Meals from a USDA food list stored in the app, body weight and progress photos.
- English, Chinese, Korean, Japanese, Spanish, French, German and Portuguese, in kg or lb.
- Export and import of everything as one file.
- An optional AI coach that uses your own API key for Gemini, OpenAI, Anthropic or a compatible service. The key sits in the phone’s secure storage, and nothing is sent until you ask a question.

## The harder parts

**Two phones, no server.** One phone advertises as a Bluetooth LE peripheral and the other connects to it. A packet can be as small as 20 bytes, so each message is a line of JSON cut into chunks and joined again at the newline ([`frame.js`](src/partner/frame.js)).

**Clocks that disagree.** Two phones rarely agree on the time. The app sends the seconds of rest left, not the time the rest ends, and the other phone counts down on its own clock ([`link.js`](src/partner/link.js)).

**Input from another phone.** Everything received is treated as untrusted. Text is cut to length, numbers are range-checked, and unknown values are dropped.

**Not losing the log.** All data is one JSON document. A save writes a temporary file, then renames it over the old one. If a file exists but can't be read, the app says so and does not start with an empty log ([`native.js`](src/services/native.js)).

## Run it

Needs Node 24 or newer.

```bash
npm ci
```

```bash
npm run demo
```

This serves the project page and the browser demo at http://127.0.0.1:8056. The two-phone part uses the real partner code, with a browser channel in place of Bluetooth.

To build the Android app you also need JDK 21 and the Android SDK. The APK goes to `android/app/build/outputs/apk/debug/`.

```bash
npm run apk
```

## Tests

`npm test` covers the calculations, the translations and the partner link, including lost connections and bad input.

`npm run ui-check` opens every screen in headless Chrome, in 8 languages, two units and two widths. It fails on overflow, cut-off text, missing translations, low contrast, small touch targets and page errors.

## Layout

```
src/core/      calculations, routine drafting, data format
src/partner/   Bluetooth transport, packets, link protocol
src/services/  files, notifications, food search, AI providers
src/ui/        screens
src/i18n/      strings in 8 languages
www/           page, styles, drawings, food data
site/          project page in three languages
tools/         demo, screen check, data build
```

It is plain JavaScript bundled with esbuild, with no UI framework. Capacitor wraps it for the phone.

## Status

A personal project, not in any app store. The partner link passes its tests and works in the demo, but I have not confirmed it on two physical phones yet. The iOS project builds for the simulator only.

## License

The code is [MIT](LICENSE). The exercise drawings are CC BY-SA 4.0 and the food data is public domain. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
