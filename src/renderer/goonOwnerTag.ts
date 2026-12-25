/*
 * Vesktop, a desktop app aiming to give you a snappier Discord Experience
 * Copyright (c) 2025 Vendicated and Vesktop contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * GoonCord: shows "✓ Verified GoonCord owner" next to the username of the real goonkatze account.
 * It is only added to username elements (not to message text or other text that happens to read
 * goonkatze), and only when Discord really has a user with that name loaded.
 */

import { UserStore } from "@vencord/types/webpack/common";

const OWNER_USERNAME = "goonkatze";
const TAG_CLASS = "goon-owner-tag";
const TAG_TEXT = "✓ Verified GoonCord owner";

function ownerExists(): boolean {
    try {
        return Object.values(UserStore.getUsers() ?? {}).some(
            (u: any) => u?.username?.toLowerCase() === OWNER_USERNAME
        );
    } catch {
        return false;
    }
}

function addTags(root: ParentNode) {
    if (!ownerExists()) return;

    // Discord marks username elements with a class that contains "username"
    for (const el of Array.from(root.querySelectorAll('[class*="username"]'))) {
        if (el.childElementCount !== 0) continue;
        if ((el.textContent ?? "").trim().toLowerCase() !== OWNER_USERNAME) continue;
        if (el.nextElementSibling?.classList.contains(TAG_CLASS)) continue;

        const tag = document.createElement("span");
        tag.className = TAG_CLASS;
        tag.textContent = TAG_TEXT;
        Object.assign(tag.style, {
            display: "inline-block",
            marginLeft: "6px",
            padding: "1px 5px",
            borderRadius: "4px",
            background: "#5865f2",
            color: "#ffffff",
            fontSize: "10px",
            fontWeight: "700",
            lineHeight: "14px",
            verticalAlign: "middle",
            whiteSpace: "nowrap"
        });
        el.insertAdjacentElement("afterend", tag);
    }
}

let scheduled = false;
function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
        scheduled = false;
        try {
            addTags(document.body);
        } catch (err) {
            console.error("GoonCord: owner tag failed", err);
        }
    });
}

function start() {
    schedule();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
} else {
    start();
}

export {};
