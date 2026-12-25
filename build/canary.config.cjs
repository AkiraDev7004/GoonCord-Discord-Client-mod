/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2026 Vendicated and Vesktop contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// GoonCord Canary: the same code as GoonCord, packaged as its own app so both can be installed
// and run at the same time. It always loads Discord's canary branch and updates from canary*.yml.
const { build } = require("../package.json");

const icon = "build/canary/icon.png";

module.exports = {
    ...build,
    appId: "dev.goon.gooncord.canary",
    productName: "GoonCord Canary",
    executableName: "gooncord-canary",
    extraMetadata: { name: "gooncord-canary" },
    directories: { output: "../Build/canary" },
    linux: {
        ...build.linux,
        icon,
        desktop: {
            entry: { ...build.linux.desktop.entry, Name: "GoonCord Canary", StartupWMClass: "gooncord-canary" }
        }
    },
    win: { ...build.win, icon },
    mac: {
        ...build.mac,
        icon,
        // the bundled asset catalog only holds the stable icon
        extendInfo: { ...build.mac.extendInfo, CFBundleIconName: undefined }
    },
    dmg: { ...build.dmg, icon: undefined },
    publish: { ...build.publish, channel: "canary" }
};
