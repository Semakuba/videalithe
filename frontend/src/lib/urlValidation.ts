import type { PlatformInfo } from '../components/UrlInputBar.types';
import { detectPlatform } from './platforms';

export interface UrlValidationResult {
  isValid: boolean;
  platform: PlatformInfo | null;
  error: string | null;
}

export const URL_ERRORS = {
  EMPTY:
    'Aucun lien saisi. Le champ est vide. Collez une URL TikTok, YouTube, Instagram, Facebook ou X pour lancer l\'analyse.',
  MALFORMED:
    'Lien incomplet ou invalide. L\'adresse saisie ne commence pas par https:// ou http://. Vérifiez le lien copié puis réessayez.',
  UNSUPPORTED_DOMAIN:
    'Domaine non pris en charge. Vidéalithe analyse actuellement TikTok, YouTube, Instagram, Facebook et X. Collez un lien issu de l\'une de ces plateformes.',
  SERVICE_UNAVAILABLE:
    'Service indisponible. Le serveur d\'analyse ne répond pas actuellement. Réessayez dans 30 secondes.',
} as const;

const BLOCKED_SCHEMES = ['file:', 'javascript:', 'data:', 'vbscript:'];

export function validateVideoUrl(
  rawUrl: string,
  options: { allowEmpty?: boolean } = {},
): UrlValidationResult {
  const trimmed = rawUrl.trim();

  if (!trimmed) {
    return {
      isValid: false,
      platform: null,
      error: options.allowEmpty ? null : URL_ERRORS.EMPTY,
    };
  }

  const lower = trimmed.toLowerCase();
  if (BLOCKED_SCHEMES.some((scheme) => lower.startsWith(scheme))) {
    return {
      isValid: false,
      platform: null,
      error: URL_ERRORS.MALFORMED,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      isValid: false,
      platform: null,
      error: URL_ERRORS.MALFORMED,
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      isValid: false,
      platform: null,
      error: URL_ERRORS.MALFORMED,
    };
  }

  const platform = detectPlatform(trimmed);
  if (!platform) {
    return {
      isValid: false,
      platform: null,
      error: URL_ERRORS.UNSUPPORTED_DOMAIN,
    };
  }

  return {
    isValid: true,
    platform,
    error: null,
  };
}
