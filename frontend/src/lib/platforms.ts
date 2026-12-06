import type { ReactNode } from 'react';
import { createElement } from 'react';
import type { PlatformId, PlatformInfo } from '../components/UrlInputBar.types';

export const SUPPORTED_PLATFORMS: readonly PlatformInfo[] = [
  { id: 'tiktok', label: 'TikTok', domains: ['tiktok.com'] },
  { id: 'youtube', label: 'YouTube', domains: ['youtube.com', 'youtu.be'] },
  { id: 'instagram', label: 'Instagram', domains: ['instagram.com'] },
  { id: 'facebook', label: 'Facebook', domains: ['facebook.com'] },
  { id: 'x', label: 'X', domains: ['x.com', 'twitter.com'] },
] as const;

export const SUPPORTED_DOMAINS: readonly string[] = SUPPORTED_PLATFORMS.flatMap(
  (p) => p.domains,
);

export function detectPlatform(rawUrl: string): PlatformInfo | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  for (const platform of SUPPORTED_PLATFORMS) {
    if (platform.domains.some((d) => host === d || host.endsWith(`.${d}`))) {
      return platform;
    }
  }
  return null;
}

export function renderPlatformIcon(platformId: PlatformId): ReactNode {
  const commonProps = {
    xmlns: 'http://www.w3.org/2000/svg',
    width: 16,
    height: 16,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (platformId) {
    case 'tiktok':
      return createElement(
        'svg',
        commonProps,
        createElement('path', { d: 'M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5' }),
      );
    case 'youtube':
      return createElement(
        'svg',
        commonProps,
        createElement('rect', { x: 2, y: 5, width: 20, height: 14, rx: 4 }),
        createElement('polygon', { points: '10 9 16 12 10 15 10 9' }),
      );
    case 'instagram':
      return createElement(
        'svg',
        commonProps,
        createElement('rect', { x: 3, y: 3, width: 18, height: 18, rx: 5 }),
        createElement('circle', { cx: 12, cy: 12, r: 4 }),
        createElement('circle', { cx: 17.5, cy: 6.5, r: 0.5 }),
      );
    case 'facebook':
      return createElement(
        'svg',
        commonProps,
        createElement('path', {
          d: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z',
        }),
      );
    case 'x':
      return createElement(
        'svg',
        commonProps,
        createElement('path', { d: 'M4 4l16 16' }),
        createElement('path', { d: 'M20 4L4 20' }),
      );
  }
}
