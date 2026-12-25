// GoonCord extras, same behaviour as the Electron app: OLED black, no passkeys, owner tag
(() => {
    const OWNER = "goonkatze";

    const deny = () => Promise.reject(new DOMException("Passkeys are disabled in GoonCord", "NotAllowedError"));
    if (navigator.credentials) {
        navigator.credentials.get = deny;
        navigator.credentials.create = deny;
    }

    function ownerExists() {
        try {
            const users = window.Vencord.Webpack.Common.UserStore.getUsers();
            return Object.values(users).some(u => u?.username?.toLowerCase() === OWNER);
        } catch {
            return false;
        }
    }

    function addTags() {
        if (!ownerExists()) return;
        for (const el of document.querySelectorAll('[class*="username"]')) {
            if (el.childElementCount !== 0 || el.textContent.trim().toLowerCase() !== OWNER) continue;
            if (el.nextElementSibling?.classList.contains("goon-owner-tag")) continue;
            const tag = document.createElement("span");
            tag.className = "goon-owner-tag";
            tag.textContent = "✓ Verified GoonCord owner";
            tag.style.cssText =
                "display:inline-block;margin-left:6px;padding:1px 5px;border-radius:4px;background:#5865f2;color:#fff;font:700 10px/14px sans-serif;vertical-align:middle;white-space:nowrap";
            el.after(tag);
        }
    }

    function start() {
        const style = document.createElement("style");
        style.textContent =
            ".theme-dark{--background-primary:#000;--background-secondary:#000;--background-secondary-alt:#000;--background-tertiary:#000;--background-base-low:#000;--background-base-lower:#000;--background-base-lowest:#000}";
        document.head.append(style);

        let scheduled = false;
        new MutationObserver(() => {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(() => {
                scheduled = false;
                addTags();
            });
        }).observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
    else start();
})();
