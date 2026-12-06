import { Activity, FileText, Palette, Sparkles } from 'lucide-react';

const FEATURES = [
  {
    icon: FileText,
    title: 'Transcription',
    description:
      'Word-level timestamps, langue auto-détectée (Whisper int8)',
  },
  {
    icon: Palette,
    title: 'Palettes par scène',
    description: '5 couleurs dominantes en CIELAB, précision chromatique',
  },
  {
    icon: Activity,
    title: 'Mouvement',
    description: 'Easing (ease-in, ease-out, linear), cuts, transitions',
  },
  {
    icon: Sparkles,
    title: 'Synthèse IA',
    description:
      'Analyse créative en 6 sections (hook, palette, rythme, mouvement, style, cohérence)',
  },
] as const;

export function FeaturesGrid() {
  return (
    <section
      aria-labelledby="features-grid-title"
      className="w-full py-12 px-6 max-w-6xl mx-auto space-y-10"
    >
      <h2
        id="features-grid-title"
        className="font-display text-3xl font-bold text-center text-ink-primary"
      >
        Tout ce que vous extrayez
      </h2>

      <div className="flex justify-center mb-8">
        <img
          src="/features-visual.svg"
          alt=""
          aria-hidden="true"
          className="w-full max-w-md opacity-90 [filter:invert(1)_hue-rotate(180deg)] dark:[filter:none]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <article
              key={feature.title}
              className="bg-surface-card border border-border rounded-lg p-6 shadow-[var(--shadow-card)] space-y-3"
            >
              <Icon
                size={28}
                strokeWidth={1.5}
                className="text-primary"
                aria-hidden="true"
              />
              <h3 className="font-display text-lg font-semibold text-ink-primary">
                {feature.title}
              </h3>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {feature.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
