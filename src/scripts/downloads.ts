/**
 * Fills the download buttons in from the app's GitHub releases, so a new release shows up here
 * without rebuilding the site, and suggests the right download for the visitor's device. Without
 * JavaScript (or if GitHub can't be reached) every button simply opens the releases page.
 */

const REPO = 'Vergil-am/chofo-releases';
export const RELEASES_PAGE = `https://github.com/${REPO}/releases`;
/** Shown until the releases are read, and the oldest release offered. */
const MIN_VERSION = '0.1.0';

export type AssetKind = 'android-arm64' | 'android-arm32' | 'android-universal' | 'windows' | 'macos' | 'linux';

const PATTERNS: Record<AssetKind, RegExp> = {
  'android-arm64': /arm64-v8a.*\.apk$/i,
  'android-arm32': /armeabi-v7a.*\.apk$/i,
  'android-universal': /universal.*\.apk$/i,
  windows: /\.msi$/i,
  macos: /\.dmg$/i,
  linux: /\.deb$/i,
};

interface Asset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface Release {
  tag_name: string;
  draft: boolean;
  html_url: string;
  assets: Asset[];
}

type Version = [number, number, number, boolean];

/** "v1.2.3" or "1.2.3-beta" → [1, 2, 3, isPrerelease]; null for anything else. */
function parseVersion(tag: string): Version | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(-.+)?$/.exec(tag.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3]), match[4] !== undefined];
}

function compare(a: Version, b: Version): number {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return (a[i] as number) - (b[i] as number);
  // 1.0.0-beta comes before 1.0.0.
  return Number(b[3]) - Number(a[3]);
}

/**
 * The newest release (by version number) from [MIN_VERSION] on, or null. Pre-releases count:
 * every release so far is an "-alpha".
 */
async function latestRelease(): Promise<Release | null> {
  const response = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=30`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) return null;
  const releases = (await response.json()) as Release[];
  const minimum = parseVersion(MIN_VERSION)!;
  let best: { release: Release; version: Version } | null = null;
  for (const release of releases) {
    const version = parseVersion(release.tag_name);
    if (release.draft || !version || compare([version[0], version[1], version[2], false], minimum) < 0) continue;
    if (!best || compare(version, best.version) > 0) best = { release, version };
  }
  return best?.release ?? null;
}

interface Platform {
  kind: AssetKind | 'ios' | null;
  label: string;
}

/**
 * The visitor's device, from the browser. TVs get the 32-bit APK: many run 32-bit Android even on
 * 64-bit chips, and the 64-bit ones run 32-bit apps too. (The TV card offers the universal APK
 * for the rare TV that doesn't.)
 */
function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    return { kind: 'ios', label: '' };
  }
  if (/Android/i.test(ua)) {
    if (/\bTV\b|GoogleTV|AFT[A-Z]|BRAVIA|SmartTV/i.test(ua)) {
      return { kind: 'android-arm32', label: 'Download for Android TV' };
    }
    return { kind: 'android-arm64', label: 'Download for Android' };
  }
  if (/Windows/i.test(ua)) return { kind: 'windows', label: 'Download for Windows' };
  if (/Macintosh|Mac OS X/i.test(ua)) return { kind: 'macos', label: 'Download for macOS' };
  if (/Linux|X11/i.test(ua)) return { kind: 'linux', label: 'Download for Linux' };
  return { kind: null, label: '' };
}

function megabytes(bytes: number): string {
  return `${Math.round(bytes / 1_000_000)} MB`;
}

export async function setUpDownloads(): Promise<void> {
  const platform = detectPlatform();
  const primary = document.querySelector<HTMLAnchorElement>('[data-primary-download]');
  const primaryLabel = document.querySelector<HTMLElement>('[data-primary-label]');
  const primaryNote = document.querySelector<HTMLElement>('[data-primary-note]');

  if (platform.kind === 'ios' && primaryNote) {
    primaryNote.textContent = "Chofo isn't on iPhone or iPad yet. It's on Android, Android TV, Windows, macOS and Linux.";
  }

  let release: Release | null = null;
  try {
    release = await latestRelease();
  } catch {
    // Offline, or GitHub's rate limit: the buttons keep pointing at the releases page.
  }

  for (const element of document.querySelectorAll<HTMLElement>('[data-version]')) {
    element.textContent = release ? release.tag_name.replace(/^v/, '') : MIN_VERSION;
  }

  const assetFor = (kind: AssetKind): Asset | undefined => {
    const assets = release?.assets ?? [];
    const match = assets.find((asset) => PATTERNS[kind].test(asset.name));
    if (match || kind !== 'android-universal') return match;
    // Some releases name the universal APK without saying so (e.g. chofo-0.1.3.apk).
    return assets.find((asset) => /\.apk$/i.test(asset.name) && !/arm64|armeabi|x86/i.test(asset.name));
  };

  for (const button of document.querySelectorAll<HTMLAnchorElement>('[data-asset]')) {
    const kind = button.dataset.asset as AssetKind;
    const asset = assetFor(kind);
    const note = document.querySelector<HTMLElement>(`[data-asset-note="${button.id}"]`);
    if (asset) {
      button.href = asset.browser_download_url;
      button.removeAttribute('target');
      if (note) note.textContent = `${asset.name} · ${megabytes(asset.size)}`;
    } else {
      button.setAttribute('aria-disabled', 'true');
      if (note) note.textContent = release ? 'Not in this release yet' : 'Coming soon';
    }
  }

  if (!primary || !primaryLabel || platform.kind === null || platform.kind === 'ios') return;
  const asset = assetFor(platform.kind);
  primaryLabel.textContent = platform.label;
  if (asset && release) {
    primary.href = asset.browser_download_url;
    if (primaryNote) {
      primaryNote.textContent = `Version ${release.tag_name.replace(/^v/, '')} · ${megabytes(asset.size)} · Other devices below`;
    }
  } else if (primaryNote) {
    primaryNote.textContent = 'Coming soon for this device. See the other downloads below.';
  }
}
