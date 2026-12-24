# Casio Gauge for vIDE

An ABL-100WEG-inspired usage view for vIDE 0.3.7+. The renderer uses the host's React runtime and usage API. It needs no credentials or network access.

## Local build

Run `npm ci`, `npm test`, `npx tsc --noEmit` and `npm run build`. In a development build of vIDE, choose **Load app from folder…** and select `dist/`. Right-click the usage panel and select **View → Casio Gauge**.

Run `npm run package` after building to create the installable ZIP in `release/`.

## Layout

The outer case offsets the usage panel's horizontal and vertical padding. The display sizes itself to the chat width and moves labels above the digits on narrow panels. Check both 320px and 512px widths when changing the layout.

## Screenshots

`assets/screenshot-*.png` are listed in the manifest `screenshots` field and shown on the Store page. Retake them after a visual change: dark theme at normal pace, light theme running out, 1000×400 at 2x.
