# Mac Fan Studio

[Interactive demo](https://macfanstudio.github.io/#demo) · [24-second film](https://macfanstudio.github.io/media/studio.mp4) · [Guide and support](https://macfanstudio.github.io/#guide) · [Privacy](https://macfanstudio.github.io/#privacy)

Explore temperature monitoring, fan profiles and performance history on Apple silicon Macs. The browser demo uses sample data. It never reads sensors or controls your Mac.

Mac Fan Studio 1.10 requires an Apple silicon Mac running macOS 14 or later. Free tracks CPU and memory use, thermal pressure and the last hour of activity. On [supported Macs](https://macfanstudio.github.io/#compatibility), Free also shows fan RPM and a temperature summary for the CPU, GPU, battery and SSD. macOS controls the fans. Pro adds individual sensor details, 30 days of history and, on compatible Macs, fan control, custom profiles, fan analysis and [Turbo](https://macfanstudio.github.io/mac-fan-test.html#turbo).

Free and Pro use the same disk image. A one-time $14.99 Pro license covers up to three Macs. Polar emails the key for activation in Settings → License. See [privacy](https://macfanstudio.github.io/#privacy) for details on license verification.

[Download 1.10](https://github.com/macfanstudio/macfanstudio.github.io/releases/download/v1.10/Mac-Fan-Studio-1.10.dmg) · [Press kit](https://macfanstudio.github.io/press.html) · [Cooling guides](https://macfanstudio.github.io/#resources)

You can also use our [Homebrew tap](https://github.com/macfanstudio/homebrew-tap).

```sh
brew install --cask macfanstudio/tap/mac-fan-studio
```

Both editions check for signed updates at launch and daily when automatic checks are enabled. You can also choose **Check for Updates…** in the menu bar. If you use 1.9 or earlier, install the disk image once to get the updater.

After updating, open Mac Fan Studio from Applications. If Pro asks for approval, choose **Settings → Enable fan service** and follow the macOS prompt. [Set up automatic cooling and per-fan RPM ranges](https://macfanstudio.github.io/mac-thermal-profiles.html#presets).

This repository contains the public demo and documentation. For product help, contact [Mac Fan Studio support](mailto:macfanstudio@tikistudios.io).
