<p align="center">
  <img src="docs/images/banner.png" alt="Hevier: workout tracker for Android" width="760">
</p>

<p align="center">
  <a href="https://github.com/hamzaamry/hevier/actions/workflows/check.yml"><img src="https://github.com/hamzaamry/hevier/actions/workflows/check.yml/badge.svg" alt="Checks"></a>
  <a href="https://sonarcloud.io/summary/new_code?id=hamzaamry_hevier"><img src="https://sonarcloud.io/api/project_badges/measure?project=hamzaamry_hevier&metric=alert_status" alt="Quality gate"></a>
  <a href="https://sonarcloud.io/summary/new_code?id=hamzaamry_hevier"><img src="https://sonarcloud.io/api/project_badges/measure?project=hamzaamry_hevier&metric=coverage" alt="Coverage"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-008CFF" alt="License: AGPL-3.0"></a>
  <img src="https://img.shields.io/badge/platform-Android-1C1C1E" alt="Platform: Android">
</p>

<p align="center">
  <b>A free, open-source workout tracker that shows what your training does to each muscle.</b><br>
  Lifting and cardio. On your phone only. No account, no ads, no subscription.
</p>

<p align="center">
  <a href="#install-on-your-phone"><b>Install it on your phone</b></a> · no computer needed
</p>

<table align="center">
  <tr>
    <td align="center"><b>All features free</b><br><sub>no paywall, no lock icons</sub></td>
    <td align="center"><b>Offline, private</b><br><sub>SQLite on the phone, PC backup</sub></td>
    <td align="center"><b>Cited science</b><br><sub>every rule names its study</sub></td>
  </tr>
  <tr>
    <td align="center"><b>Recovery map</b><br><sub>lifting <i>and</i> cardio</sub></td>
    <td align="center"><b>5,400+ exercises</b><br><sub>from openGym</sub></td>
    <td align="center"><b>Works when closed</b><br><sub>notification timer, 4 widgets</sub></td>
  </tr>
</table>

<table align="center">
  <tr>
    <td align="center" valign="top"><img src="docs/images/screens/home.png" alt="Home: next workout in your cycle and your feed" width="230"><br><sub><b>Home</b> · next in your cycle</sub></td>
    <td align="center" valign="top"><img src="docs/images/screens/log-workout.png" alt="Log Workout with the rest timer running" width="230"><br><sub><b>Log Workout</b> · rest timer, last session's numbers</sub></td>
    <td align="center" valign="top"><img src="docs/images/screens/recovery.png" alt="Recovery map: which muscles are ready" width="230"><br><sub><b>Recovery map</b> · what's ready to train</sub></td>
  </tr>
</table>

> **Unofficial.** Hevier is a hobby project inspired by the Hevy app. It is not
> affiliated with, endorsed by or connected to Hevy or its makers. "Hevy" is
> their trademark. Hevier contains no Hevy code or assets.

## Install on your phone

No computer needed.

1. On your phone, open [the latest release](https://github.com/hamzaamry/hevier/releases/latest)
   and download the file named `hevier-x.y.z.apk`. The other files there are not
   for you (`SHA256SUMS` lets you check the download).
2. Open the downloaded file. The first time, Android says your phone isn't
   allowed to install apps from this source. Tap **Settings**, turn on **Allow
   from this source** for your browser (or the Files app), go back, and tap
   **Install**.
3. Open Hevier. It asks your name, which figure to show on the exercise
   pictures, your body weight, and whether you are coming from Hevy. Every
   question can be skipped.

The exercise library (5,400+ exercises) is in the app from the first launch.
The public APK has no exercise pictures: their licence does not allow shipping
them here, so the app shows a placeholder.

### Updates

Hevier looks for a new version once a day, when you open it. When there is
one, it asks:

- **Update** downloads it in the background. A thin blue line under the status
  bar shows the progress, and you can keep using the app (even during a
  workout).
- When the download is done, **Install** hands it to Android, which asks you
  to confirm. (In the middle of a workout, this prompt waits until you finish:
  installing closes the app.) The first time, Android also asks you to allow
  Hevier itself to install apps: the same **Allow from this source** switch,
  this time for Hevier. Hevier closes while it installs; open it again if it
  doesn't come back by itself.
- Your workouts are kept: every release is signed with the same key, which is
  what lets Android install over the old app.

**Settings → About** shows your version, lets you check right now, and has a
switch to turn the daily check off. Hevier asks GitHub's public releases page
and sends nothing about you (see [Your data](#your-data)).

Want to build it yourself instead? See [Build from source](#build-from-source).
New versions are published by the maintainer: [how](CONTRIBUTING.md#releases).

## Features

### Logging
- **Fast sets:** weight and reps, time or distance, plus warm-up and failure sets
- **Rest timer** per exercise, with a clock, a stopwatch and Keep Awake
- **Records burn** as you set them: weight, e1RM, volume, reps, time, distance; one more rep than last time counts too
- **"Reps left"** after your last set, so the app knows how hard it was
- **Per-hand weight** for dumbbell exercises
- **Past workouts:** edit, copy or delete, log one for a past day, save as a routine

### Routines and cycle
- Routines in folders, reordered by drag and drop
- A **training cycle** (Upper A → Lower A → Upper B → …) that tells you what's
  next, on Home and in a widget
- After a workout, offers to update the routine with what you actually did

### Statistics, all free

<table align="center">
  <tr>
    <td align="center" valign="top"><img src="docs/images/screens/statistics.png" alt="Statistics: the last 7 days on the body, in research-based zones" width="230"><br><sub><b>Body graph</b> · sets per muscle this week</sub></td>
    <td align="center" valign="top"><img src="docs/images/screens/distribution.png" alt="Muscle distribution radar, compared with the period before, and which muscles go up or down" width="230"><br><sub><b>Muscle distribution</b> · vs. the period before</sub></td>
    <td align="center" valign="top"><img src="docs/images/screens/weak-spots.png" alt="Weak spots: a square per week for each muscle, bright when it got enough sets" width="230"><br><sub><b>Weak spots</b> · the last 8 weeks</sub></td>
  </tr>
</table>

- **Body graph:** the last 7 days' sets per muscle; tap a muscle or a day to see what's behind it
- **Body log:** weight, tape measurements and progress photos, with an overlay to
  match your last pose and a before/after compare
- **Recovery map:** what's ready to train, after [lifting and cardio](#cardio-counts-too)
- **Sets per muscle** against the period before, down to every exercise
- **Muscle distribution** radar, which muscles go up or down, and **push / pull balance**, with a warning
- **Weak spots:** how many of the last 8 weeks gave each muscle enough work
- **Main exercises:** what you do most, and what climbed or fell
- **Monthly report:** every lift against the month before, new heaviest weights, and your days

<table>
<tr>
<td valign="top">

### Based on research, not guesses
- **Hard sets count.** At or within 3 reps of failure = 1 set; easier counts less (Robinson 2024).
- **Helpers count half.** Triceps in a bench press = ½ set (Pelland 2024).
- **Zones with sources.** 3 hard sets/week **maintain** (Bickel 2011); 4+ **grow** (Pelland 2024).
- **Recovery from studies.** 1 hard set ≈ a day tired; 4+ up to three days.

An estimate, labelled as one. Gaps are written down in [`docs/science/`](docs/science/).

</td>
<td width="250" valign="top"><img src="docs/images/screens/how-sets-count.png" alt="How sets are counted, explained in the app" width="230"></td>
</tr>
<tr>
<td valign="top">

### Cardio counts too
- **Six activities:** sprints, running, hiking, walking, tennis, football.
- **Each loads its own muscles:** the legs for all; the shoulders too for tennis.
- **Tap Easy, Normal or Hard.** Skipping the tap counts as Normal.
- **Longer tires more,** but less per minute.
- **Rest timer off** by default.
- **Conditioning card:** weekly minutes vs. the WHO guideline, without pushing for more.

The cardio numbers are estimates, not study results: [`recovery.md`](docs/science/recovery.md).

</td>
<td width="250" valign="top"><img src="docs/images/screens/cardio-recovery.png" alt="Recovery map: legs marked heavy after a run and a sprint session" width="230"></td>
</tr>
<tr>
<td valign="top">

### 5,400+ exercises
- Barbell, dumbbell, cable, machine, band and bodyweight versions.
- Muscles and step-by-step instructions ([openGym](#credits)).
- Search by name; filter by equipment or muscle.
- Each exercise has a page with your chart, records and history.

</td>
<td width="250" valign="top"><img src="docs/images/screens/exercises.png" alt="Exercise search: many variations of each movement" width="230"></td>
</tr>
</table>

### Notification and widgets

<table align="center">
  <tr>
    <td align="center" valign="top"><img src="docs/images/screens/notification.png" alt="Workout notification with rest countdown and Skip, -15s, +15s buttons" width="360"><br><sub><b>Workout notification</b> · next set and rest countdown, with Complete Set, Skip, -15s and +15s, even in the background</sub></td>
    <td align="center" valign="top"><img src="docs/images/screens/widgets.png" alt="Four home-screen widgets: calendar, weekly volume, next in cycle, recovery" width="360"><br><sub><b>Home-screen widgets</b> · calendar, weekly volume, next in cycle, recovery map</sub></td>
  </tr>
</table>

### Your data
- **Import** your history from Hevy: Settings → Data → Import from Hevy
- **Hevier Sync**: a small PC program that keeps a backup of the phone over
  Wi-Fi or a USB cable, and can restore it
- Everything lives on the phone: no account, no server, no tracking. The only
  thing the app does over the internet by itself is the daily look for a new
  version (it asks GitHub's public releases page and sends nothing about
  you); turn it off in Settings → About

<details>
<summary>Importing from Hevy</summary>

In Hevy, open Settings → Export & Import Data → Export workouts and save the
CSV on your phone. In Hevier, choose Settings → Data → Import from Hevy, pick
the file, check the preview, and tap Import.

- **It only adds.** Your Hevier history stays as it is. A workout already
  there (same title and start time) is skipped, so importing the same file
  twice does nothing.
- **Preview first.** Nothing is saved until you tap Import. The preview shows
  the number of workouts, the dates, the exercises, and the ones that are not
  in the catalogue (they are added as your own exercises).
- **All or nothing.** If anything fails, nothing is added.
- **Names.** Exercises are named as in your file, unless Hevier already has
  workouts under another name for the same exercise.
- **Units and time zone.** Pounds and miles are converted to kg and km.
  Hevy's dates have no time zone, so they are read in your phone's.
- **No numbers, bad rows.** An exercise logged without weight, reps, time or
  distance (like Stretching) is left out. Unreadable rows are skipped; if more
  than 1 row in 10 can't be read, or the file isn't a Hevy export, you get a
  message and nothing is imported.
- Hevy's export has workouts only, so make your routines in the app.

</details>

<sub>Screenshots use demo data. Exercise pictures aren't part of this repository
(see [Exercise pictures](#exercise-pictures)), so the app shows a placeholder
instead.</sub>

## Build from source

You need Node.js 22+, [pnpm](https://pnpm.io) (`corepack enable` gives you the
right version), the Android SDK, and an emulator or an Android phone with
USB debugging on. The app has its own native modules, so it doesn't run in
Expo Go: build it once with

```bash
pnpm install
pnpm android        # expo run:android, from apps/mobile
```

After that, `pnpm mobile` (`expo start`) serves code changes to the installed app.

Checks (types, lint, tests, for every package through Turborepo):

```bash
pnpm check
```

They also run before every commit: `pnpm install` turns on the git hook in
`.githooks/pre-commit`.

### Load a Hevy history from your computer (optional)

Most people import in the app (see [Your data](#your-data)). This script is for
development: it builds a fresh database from the CSV on your computer and puts
it on a connected phone, with the whole exercise library already in it.

```bash
apps/mobile/scripts/load-device.sh path/to/workouts.csv
```

It **replaces** the app's data on the device, and needs a build made with
`HEVIER_DEBUGGABLE=1` (see [Release build on your phone](#release-build-on-your-phone)).

- **Time zone:** the dates are read in this computer's zone (printed when the
  script runs). If you trained elsewhere:
  `HEVIER_TIMEZONE=Europe/Paris scripts/load-device.sh path/to/workouts.csv`
- **Safety:** if nothing can be read, or more than 1 row in 10 is skipped, it
  stops and your app's data is left alone.
- Units, exercises without numbers and bad rows are handled as in the app.

### Exercise pictures

The exercise stills and clips are licensed by Gym visual to openGym only, so
they are **not** in this repository. Without them the app shows a placeholder.
If you have your own licensed copy, put it in `packages/catalogue/media/` and
`apps/mobile/scripts/load-device.sh` copies it onto the device.

### Hevier Sync (PC backup)

```bash
pnpm install
pnpm sync
```

Scan the QR code it shows from the app (Profile → Settings → Sync with PC).
Backups go to `~/HevierBackup`. Settings, what it keeps and its safety model:
[apps/sync/README.md](apps/sync/README.md).

### Release build on your phone

```bash
cd apps/mobile
npx expo prebuild --platform android
(cd android && ./gradlew assembleRelease)
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

`install -r` installs over the old app and keeps its data. The build is signed
with the key described in `~/.config/hevier/keystore.properties` (`storeFile`,
`storePassword`, `keyAlias`, `keyPassword`), or with the debug key if that file
doesn't exist. Keep your key safe: an update signed with another key can't be
installed over the old app, and uninstalling wipes its data.

A release build isn't debuggable unless you prebuild with `HEVIER_DEBUGGABLE=1`.
`apps/mobile/scripts/load-device.sh` needs that to copy data in, but it also lets anyone
with the phone on USB read the app's data.

## Contributing

Pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has the code
rules, the [repo layout](CONTRIBUTING.md#repo-layout) and the checks to run first.

## Licence

Hevier is free software under the [GNU AGPL v3.0](LICENSE). The bundled exercise
catalogue comes from openGym, which is AGPL too.

## Credits

See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for the full list:

- Exercise catalogue: [openGym](https://github.com/DuarteSantos8/openGym) (AGPL-3.0),
  partly from ExerciseDB via hasaneyldrm/exercises-dataset (MIT)
- Body map: [MuscleMap](https://github.com/Jsplice/MuscleMap) (MIT)
- Figtree and Barlow Condensed fonts (SIL Open Font License), Phosphor icons (MIT), Lucide icon (ISC)
