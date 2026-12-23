# Third-party notices

The MIT license in `LICENSE` covers the code in this repository. It does not cover the files below.

## Exercise drawings (`www/art/*.txt`), CC BY-SA 4.0

SVG path data copied from [GymMane](https://github.com/InlitX/GymMane) (`assets/art/`). GymMane took the drawings from [Workout Guide](https://github.com/bryllim/workout-guide) by Bryl Lim, which builds on [Everkinetic](https://github.com/everkinetic/data). All three release the artwork under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The shapes are unchanged. If you change a drawing and share it, it has to stay under CC BY-SA 4.0. No GymMane code (GPL-3.0) is used here.

The pictures and video in `docs/` and `site/media/` show these drawings.

## Food data (`www/food.json`), public domain

Taken from [USDA FoodData Central](https://fdc.nal.usda.gov/), published under CC0 1.0. `tools/build_food.py` produces the file.

## Fonts on the project page (`site/fonts/`), SIL Open Font License 1.1

- Barlow. Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow)
- League Gothic. Copyright 2010 The League Gothic Project Authors (https://github.com/theleagueof/league-gothic)

License text: `LICENSES/OFL-1.1.txt`. The app itself uses the phone's own fonts.

## npm packages

Installed by `npm ci`, not stored here. An APK built from this repository contains the runtime ones.

| Package | License |
| --- | --- |
| `@capacitor/android`, `core`, `ios`, `filesystem`, `haptics`, `local-notifications`, `share` | MIT |
| `@capawesome-team/capacitor-android-foreground-service` | MIT |
| `capacitor-secure-storage-plugin` | MIT |
| `@capgo/capacitor-bluetooth-low-energy` | MPL-2.0 |
| `@capgo/native-purchases` | MPL-2.0 |
| `@capacitor/synapse` | ISC |
| `tslib` | 0BSD |

The two MPL-2.0 packages are used unmodified. Anyone distributing an APK has to say where their source is: [bluetooth-low-energy](https://github.com/Cap-go/capacitor-bluetooth-low-energy), [native-purchases](https://github.com/Cap-go/capacitor-native-purchases).
