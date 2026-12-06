# WAVE

A mobile-first music player built with Vite and Capacitor.

## Music sources

- **Jamendo** — track search and streaming through the official Jamendo API. The app includes the documented public test Client ID for evaluation; configure your own Client ID in the Catalog screen for ongoing use.
- **Internet Archive** — searches audio items, checks item metadata, and only lists files when a Creative Commons or public-domain license URL is present.
- **SoundCloud** — official embedded player for public track or playlist URLs.
- **Local files** — select audio files from the device.

The catalogue searches Jamendo and Internet Archive in parallel and combines the results. Availability, playback and reuse permissions depend on each source and the license attached to the individual recording. The app does not download or bundle either catalogue.

## Build locally

```bash
npm install
npm run build
npx cap add android
npx cap sync android
```

GitHub Actions builds a debug APK on pushes to `main` and manual workflow dispatch.
