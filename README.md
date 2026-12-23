# Rackpal

English | [简体中文](README.zh-CN.md) | [한국어](README.ko.md)

A gym log for Android. It shows what you lifted last time, tells you when to go up, and runs the rest timer. Everything stays on the phone: no account, no server.

You use it on your own. If someone trains with you, the two phones can also pair over Bluetooth.

[![Rackpal demo](docs/demo.webp)](docs/demo.mp4)

Click the preview for the full video (31 s, no sound). It was recorded from `npm run demo` with made-up training data.

| During a set | History and weekly volume | Weekly routine |
| --- | --- | --- |
| ![Bench press, set 2 of 4, 230 lb for 5, resting 2:57](docs/live.webp) | ![Calendar and a body map of weekly sets](docs/history.webp) | ![Routine from Monday to Sunday](docs/routine.webp) |

## What it does

- Shows last session's sets, today's target and the plates for each side of the bar.
- Offers the next weight only after at least two sets at your top weight, all hitting their reps with one or more in reserve.
- Starts the rest timer when you finish a set, and notifies you when it ends.
- Counts weekly sets per muscle, done and planned, against a target range.
- Drafts a training week from your goal, days per week and equipment. This is a set of rules, not an AI.
- Logs meals from a USDA food list stored in the app, body weight and progress photos.
- Runs in 8 languages, in lb or kg.

There is also an optional AI coach. It needs your own API key for Gemini, OpenAI, Anthropic or a compatible service. The key sits in the phone's secure storage, and nothing is sent until you ask a question.

## Training with a partner

One phone shows a four-digit code, the other types it in. Each person then sees the other's exercise, weight and rest time, and can ask for a spot.

![One phone shows "Sam needs a spot", the other shows Alex's set and rest time](docs/partner.webp)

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

This opens two phones side by side at http://127.0.0.1:8056. They use the real partner code, with a browser channel in place of Bluetooth.

To build the Android app you also need JDK 21 and the Android SDK. The APK goes to `android/app/build/outputs/apk/debug/`.

```bash
npm run apk
```

## Tests

`npm test` covers the calculations, the translations and the partner link, including lost connections and bad input.

`npm run ui-check` opens every screen in headless Chrome, in 8 languages, two units and two widths. It fails on overflow, cut-off text, missing translations and page errors.

## Layout

```
src/core/      calculations, routine drafting, data format
src/partner/   Bluetooth transport, packets, link protocol
src/services/  files, notifications, food search, AI providers
src/ui/        screens
src/i18n/      strings in 8 languages
www/           page, styles, drawings, food data
tools/         demo, screen check, data build
```

It is plain JavaScript bundled with esbuild, with no UI framework. Capacitor wraps it for the phone.

## Status

A personal project, not in any app store. The partner link passes its tests and works in the demo, but I have not confirmed it on two physical phones yet. The iOS project builds for the simulator only.

## License

The code is [MIT](LICENSE). The exercise drawings are CC BY-SA 4.0 and the food data is public domain. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
