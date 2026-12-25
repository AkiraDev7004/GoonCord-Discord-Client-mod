// The two userscript APIs Vencord's web build expects
const unsafeWindow = window;
const GM_xmlhttpRequest = options => {
    fetch(options.url, { method: options.method || "GET", headers: options.headers, body: options.data })
        .then(async res => {
            const blob = await res.blob();
            options.onload?.({
                status: res.status,
                statusText: res.statusText,
                finalUrl: res.url,
                responseHeaders: [...res.headers].map(([k, v]) => `${k}: ${v}`).join("\r\n"),
                response: options.responseType === "blob" ? blob : await blob.text()
            });
        })
        .catch(err => options.onerror?.(err));
};
