# ZENYA SPEEDTEST — GitHub Pages Edition

Premium Dark + Purple static internet speed test. Built with HTML, CSS and vanilla JavaScript. No custom backend, VPS, build step or package installation.

## Features
- Real download and upload transfer tests against public LibreSpeed-compatible backends
- Ping and jitter sampling
- Auto-select lowest-latency server from the configured public list
- Manual server selection
- Live speed chart
- Local test history (`localStorage`)
- Copy/share result and CSV export
- Responsive mobile layout and network information (where supported by browser)

## Deploy to GitHub Pages
1. Create a repository named `zenya-speedtest` (or use an existing repository).
2. Upload **all files and folders** from this project. `index.html` must be in the repository root.
3. Open repository **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then Save.
6. Wait for GitHub Pages to publish, then open the URL shown in Settings → Pages.

## Important technical notes
- The website itself is hosted entirely on GitHub Pages. Speed test traffic goes directly from the visitor's browser to third-party public LibreSpeed test servers.
- The public server list in `servers.json` is based on the LibreSpeed project's published server list. Public servers may be offline, rate-limited, geographically distant, or change their CORS configuration at any time.
- The browser requires HTTPS and valid CORS headers from each selected test backend. If a server rejects cross-origin requests, the test reports an error rather than showing fabricated results.
- This project does not host a backend, store test records on a server, identify ISP/IP, or provide a globally authoritative speed result. History is stored only in the current browser on the current device.
- Upload tests send a 5 MB payload; download tests request approximately 12 MB. Repeated tests consume mobile data. Prefer Wi-Fi or be mindful of your data allowance.
- Browser-reported network type/downlink are estimates and are not available on every browser.

## Public test backend reference
LibreSpeed documents the required download (`garbage.php`), upload/ping (`empty.php`) endpoints and CORS requirements:
https://github.com/librespeed/speedtest/blob/master/doc.md

## License
Project UI and glue code are provided for this project. Public test servers are operated by their respective providers. LibreSpeed is an independent open-source project; see its repository for license and attribution details.
