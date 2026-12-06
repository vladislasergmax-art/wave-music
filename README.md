# WAVE

A mobile-first music player interface built with Vite and Capacitor.

## Build locally
```bash
npm install
npm run build
npx cap add android
npx cap sync android
```

The GitHub Actions workflow builds a debug APK on pushes to `main` and manual workflow dispatches.

SoundCloud playback uses its official embedded player for public track or playlist URLs. Full catalogue search requires SoundCloud API credentials and is not included.
