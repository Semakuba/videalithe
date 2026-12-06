import { useState } from 'react';
import { BatchMode } from './BatchMode';
import { UploadTab } from './UploadTab';
import type { InputTab, UrlInputBarProps } from './UrlInputBar.types';
import { UrlPanel } from './UrlPanel';

export function UrlInputBar({
  onSubmit,
  onSubmitBatch,
  disabled = false,
  activeJobInProgress = false,
}: UrlInputBarProps) {
  const [activeTab, setActiveTab] = useState<InputTab>('url');

  const isDisabled = disabled || activeJobInProgress;

  return (
    <div
      className={`w-full max-w-[720px] transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isDisabled ? 'opacity-60' : 'opacity-100'
      }`}
    >
      {/* Tabs switcher avec pilule glissante */}
      <div
        role="tablist"
        aria-label="Mode d'importation vidéo"
        className="relative inline-flex items-center p-1 mb-3 rounded-md bg-surface-base border border-border"
      >
        <span
          aria-hidden="true"
          className="absolute top-1 bottom-1 left-1 w-[calc(33.333%-4px)] rounded-[7px] bg-surface-card shadow-[var(--shadow-card)] transition-transform duration-[250ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          style={{
            transform:
              activeTab === 'url'
                ? 'translateX(0%)'
                : activeTab === 'upload'
                  ? 'translateX(100%)'
                  : 'translateX(200%)',
          }}
        />
        <button
          id="tab-url"
          type="button"
          role="tab"
          aria-selected={activeTab === 'url'}
          aria-controls="panel-url"
          onClick={() => setActiveTab('url')}
          className={`focus-ring relative z-10 w-1/3 min-h-[28px] min-w-[96px] px-3 rounded-[7px] text-[13px] font-medium transition-colors duration-100 ${
            activeTab === 'url' ? 'text-ink-primary' : 'text-ink-secondary'
          }`}
        >
          URL
        </button>
        <button
          id="tab-upload"
          type="button"
          role="tab"
          aria-selected={activeTab === 'upload'}
          aria-controls="panel-upload"
          onClick={() => setActiveTab('upload')}
          className={`focus-ring relative z-10 w-1/3 min-h-[28px] min-w-[96px] px-3 rounded-[7px] text-[13px] font-medium transition-colors duration-100 ${
            activeTab === 'upload' ? 'text-ink-primary' : 'text-ink-secondary'
          }`}
        >
          Upload
        </button>
        <button
          id="tab-batch"
          type="button"
          role="tab"
          aria-selected={activeTab === 'batch'}
          aria-controls="panel-batch"
          onClick={() => setActiveTab('batch')}
          className={`focus-ring relative z-10 w-1/3 min-h-[28px] min-w-[96px] px-3 rounded-[7px] text-[13px] font-medium transition-colors duration-100 ${
            activeTab === 'batch' ? 'text-ink-primary' : 'text-ink-secondary'
          }`}
        >
          Batch
        </button>
      </div>

      {activeTab === 'url' ? (
        <UrlPanel
          onSubmit={onSubmit}
          disabled={disabled}
          activeJobInProgress={activeJobInProgress}
        />
      ) : activeTab === 'upload' ? (
        <UploadTab
          onSubmit={onSubmit}
          disabled={disabled}
          activeJobInProgress={activeJobInProgress}
        />
      ) : (
        <BatchMode
          onSubmit={onSubmitBatch ?? (() => {})}
          disabled={isDisabled}
        />
      )}
    </div>
  );
}
