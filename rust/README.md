# GoonCord in Rust (preview)

A [Tauri](https://tauri.app) app: Rust host, the system WebView2 instead of a bundled Chromium, and Vencord's web build injected into discord.com. Windows only for now.

**Has:** Vencord, OLED black, no passkeys, owner tag, tray, close to tray, single instance, links in the normal browser, a Canary variant.

**Missing compared to the Electron app:** auto update, settings page, autostart, global keybinds, rich presence, notification badge, popout windows, Vencord desktop-only plugins, Linux and macOS.

The `Rust preview` workflow builds and tests it. To build it yourself (needs Rust and Node.js):

```sh
cd rust
npx @tauri-apps/cli@2 build
npx @tauri-apps/cli@2 build --config tauri.canary.conf.json
```

`vencord/Vencord.user.js` is built from Vencord (GPL-3.0-or-later) with `pnpm buildWeb --disable-updater`.
