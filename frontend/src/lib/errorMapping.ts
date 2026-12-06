export function mapBackendError(rawError: string): string {
  const lower = rawError.toLowerCase();

  if (lower.includes('vidéo trop longue') || lower.includes('too long')) {
    return "Vidéo trop longue. La limite est de 3 minutes. Choisissez une vidéo plus courte.";
  }
  if (lower.includes('yt-dlp') || lower.includes('download')) {
    return "Impossible de récupérer la vidéo. La plateforme a refusé l'accès ou le média est privé. Vérifiez le lien puis réessayez.";
  }
  if (lower.includes('ffmpeg') || lower.includes('audio')) {
    return "Impossible d'extraire la piste audio. Le fichier est peut-être corrompu ou ne contient pas d'audio. Essayez une autre vidéo.";
  }
  if (lower.includes('whisper') || lower.includes('transcri')) {
    return "Impossible de transcrire l'audio. La piste audio est peut-être absente ou de qualité insuffisante. Vérifiez que la vidéo contient de la parole.";
  }
  if (lower.includes('opencv') || lower.includes('frame')) {
    return "Impossible d'analyser les images de la vidéo. Le codec est peut-être non supporté. Essayez un format MP4 standard.";
  }
  if (lower.includes('gemini') || lower.includes('quota') || lower.includes('api')) {
    return "La synthèse multimodale a échoué. Le quota de l'API Gemini est peut-être épuisé. Vous pouvez relancer l'analyse ou vérifier la clé API.";
  }
  if (lower.includes('timeout') || lower.includes('timed out')) {
    return "Le traitement a dépassé le temps imparti. La vidéo est peut-être trop longue ou le serveur surchargé. Réessayez dans quelques instants.";
  }
  return "L'analyse a été interrompue. Une erreur technique est survenue. Vérifiez la vidéo source puis cliquez sur Réessayer.";
}
