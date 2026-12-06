# WAVE

A mobile-first music player built with Vite and Capacitor.

## Unified music search

The app uses one search field and queries all configured sources in parallel. Results are combined into one list; users do not need to choose a provider first.

- **Audius** — searches tracks and streams available tracks through its API.
- **Deezer** — searches the catalogue and plays the 30-second previews returned by Deezer. The browser request may use a public CORS relay if Deezer blocks direct browser access.
- **Jamendo** — searches and streams tracks with a Creative Commons license URL through the Jamendo API.
- **Internet Archive** — searches audio items, checks item metadata, and only lists files when a Creative Commons or public-domain license URL is present.
- **Apple iTunes Search** — metadata lookup used to enrich matching playable results; Apple previews are not used as a general music player.
- **MusicBrainz** — metadata lookup used to enrich matching playable results; it does not provide audio playback.
- **SoundCloud** — official embedded player for public track or playlist URLs.
- **Local files** — select audio files from the device.

Only providers that return an audio stream or preview appear as playable search results. Metadata-only sources enrich matching results but are not shown as playable tracks. Availability, playback and reuse permissions depend on each source and the rights attached to the individual recording. The app does not download or bundle third-party catalogues. API availability and browser CORS behavior can change.

## Build locally

```bash
npm install
npm run build
npx cap add android
npx cap sync android
```

GitHub Actions builds a debug APK on pushes to `main` and manual workflow dispatch.
