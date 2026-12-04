# Chofo website

The download site for [Chofo](https://github.com/Vergil-am/chofo-releases): movies, shows and anime on Android, Android TV, Windows, macOS and Linux.

Built with [Astro](https://astro.build). The download buttons read the newest release of
[Vergil-am/chofo-releases](https://github.com/Vergil-am/chofo-releases/releases) in the browser, so a new release
shows up without rebuilding the site.

## Develop

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
npm run preview  # serve dist/
```

## Where things are

- `src/pages/index.astro`: the page (features, downloads, install steps).
- `src/scripts/downloads.ts`: picks the release and the right file for each button and for the visitor's device.
- `src/components/Intro.astro`: the full-screen intro, the app's startup animation. Once per tab.
- `src/components/Logo.astro`: the animated keyhole logo.
- `src/content/whats-new.md`: the release notes shown on the page. Update it with each release.
