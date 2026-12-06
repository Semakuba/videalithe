import { Layers, Link, Sparkles } from 'lucide-react';

const STEPS = [
  {
    icon: Link,
    title: '1. Collez un lien',
    description: 'URL TikTok, YouTube, Reels ou upload de fichier local',
  },
  {
    icon: Sparkles,
    title: '2. Analysez',
    description:
      "Whisper transcrit l'audio, OpenCV extrait les scènes, Gemini synthétise",
  },
  {
    icon: Layers,
    title: '3. Explorez',
    description:
      'Transcript karaoké, palettes par scène, frames clés, synthèse créative',
  },
] as const;

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="w-full py-12 px-6 max-w-6xl mx-auto space-y-10"
    >
      <h2
        id="how-it-works-title"
        className="font-display text-3xl font-bold text-center text-ink-primary"
      >
        Comment ça marche
      </h2>

      <div className="flex justify-center mb-8">
        <img
          src="/how-it-works.svg"
          alt=""
          aria-hidden="true"
          className="w-full max-w-md opacity-90 [filter:invert(1)_hue-rotate(180deg)] dark:[filter:none]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <article
              key={step.title}
              className="bg-surface-card border border-border rounded-lg p-6 shadow-[var(--shadow-card)] space-y-3"
            >
              <Icon
                size={32}
                strokeWidth={1.5}
                className="text-primary"
                aria-hidden="true"
              />
              <h3 className="font-display text-lg font-semibold text-ink-primary">
                {step.title}
              </h3>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {step.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
