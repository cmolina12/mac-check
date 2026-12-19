<p align="center">
  <img src="assets/icon.png" width="128" alt="Mac Check icon">
</p>

<h1 align="center">Mac Check</h1>

<p align="center">
  <b>Why is my Mac slow?</b> One command that tells you.
</p>

<p align="center">
  <a href="https://github.com/abue-ammar/tinycast"><img src="https://img.shields.io/badge/Tinycast-extension-5b5bd6" alt="Tinycast extension"></a>
  <img src="https://img.shields.io/badge/macOS-Apple%20Silicon-black?logo=apple" alt="macOS on Apple Silicon">
  <img src="https://img.shields.io/badge/TypeScript-React-3178c6?logo=typescript&logoColor=white" alt="TypeScript and React">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

---

Mac Check is a [Tinycast](https://github.com/abue-ammar/tinycast) extension for the moment your
Mac starts to crawl. Open **Why Is My Mac Slow** and the first row tells you what's wrong: memory, an app
hogging the CPU, a hot Mac or a nearly full disk, and which app is to blame. It's built and tested on a MacBook Air M1 with 8 GB of RAM.

## What it shows

| | |
|---|---|
| 🩺 **Why it's slow** | A plain answer, like "Low memory: Chrome", explained in the side panel |
| 🟢 **Memory pressure** | Green, yellow or red, the same signal Activity Monitor graphs |
| 💾 **Swap used** | How much memory has spilled onto the SSD |
| 🔒 **Wired memory** | Memory the system has locked and no app can free |
| ⚙️ **CPU busy** | Overall, and per app next to its memory |
| 🗄️ **Disk free** | Flagged below 10%, when macOS starts running short of room for swap |
| ⏱️ **Uptime** | With a restart hint after 3+ days when pressure isn't green |
| 📊 **Top 20 apps** | Sorted by memory, with helper processes added to their parent app. Search finds any app, not only the top 20 |

A side panel explains whatever you select: what a process is, how much memory it uses, where it
lives, and what the system numbers mean.

**Quit an app** with <kbd>⌃</kbd> <kbd>X</kbd> or from the actions menu (<kbd>⌘</kbd> <kbd>K</kbd>).
It asks first, then quits normally, so the app can still ask you to save. **Refresh** with
<kbd>⌘</kbd> <kbd>R</kbd> or <kbd>↵</kbd>.

## Install

In Tinycast, open **Settings › Extensions › Install from GitHub** and enter:

```
cmolina12/mac-check
```

Tinycast downloads, builds and installs it. Turn on extensions in Settings if you haven't already.
Reinstall the same way to update.

## Build it yourself

```sh
npm install
npm run build
```

Then in Tinycast, choose **Settings › Extensions › Add from folder** and pick `build/` (not the
project root, which gives "no built command bundles"). Tinycast copies the files, so rebuild and
add the folder again after each change.

## How it works

Everything comes from tools that ship with macOS, with no extra permissions needed:

- **Per-app memory** is each process's footprint from `top`, the same number Activity Monitor
  shows in its Memory column. **CPU** comes from `ps`, an average over the last few seconds. Processes are matched to their app bundle with `ps`, so
  "Spotify Helper (Renderer)" counts toward Spotify.
- **Pressure, swap and uptime** come from `sysctl`; **wired memory** from `vm_stat`; **disk free**
  from `df` on the Data volume, where your files live.
- **Hot Mac** is spotted when `kernel_task` uses a lot of CPU, which macOS does on purpose to
  slow the Mac down and cool it.
- **Quit** asks the app to quit through AppleScript, the same as ⌘Q. Only apps in
  `/Applications` (and similar) can be quit, never system processes.

Mac Check uses the Raycast extension format, so it should also run in Raycast, but it's only
been tested in Tinycast.

## License

[MIT](LICENSE) © Camilo Molina Plata
