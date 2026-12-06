import { MessageSquare } from 'lucide-react';

export interface FeedbackButtonProps {
  onClick: () => void;
}

export function FeedbackButton({ onClick }: FeedbackButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Envoyer un feedback"
      className="focus-ring fixed bottom-6 right-6 z-40 h-12 w-12 rounded-full bg-primary text-[var(--color-text-on-primary)] shadow-[var(--shadow-floating)] hover:scale-105 active:scale-95 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] inline-flex items-center justify-center"
    >
      <MessageSquare size={20} strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
