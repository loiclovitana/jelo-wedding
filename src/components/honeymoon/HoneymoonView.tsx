import { useEffect, useRef } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import type { TripData, TripStep } from '../../types/trip';
import '../../styles/honeymoon-tokens.css';
import { NorwayMap } from './NorwayMap';
import { StatusMessage } from './StatusMessage';
import { StepGrid } from './StepGrid';
import './HoneymoonView.css';

interface HoneymoonViewProps {
  trip: TripData | null;
  loading: boolean;
  error: string | null;
  activeStepId: string | null;
  focusNonce: number;
  selectionSource: 'map' | 'card' | 'hash';
  mode: 'embedded' | 'fullscreen';
  onMapSelectStep: (step: TripStep) => void;
  onCardSelectStep: (step: TripStep) => void;
  onResetSelection: () => void;
  onCloseFullscreen?: () => void;
  onMapReady?: () => void;
}

export function HoneymoonView({
  trip,
  loading,
  error,
  activeStepId,
  focusNonce,
  selectionSource,
  mode,
  onMapSelectStep,
  onCardSelectStep,
  onResetSelection,
  onCloseFullscreen,
  onMapReady,
}: HoneymoonViewProps) {
  const feedPaneRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mode === 'fullscreen') {
      dialogRef.current?.focus();
    }
  }, [mode]);

  // Scroll the active card inside its own scroll container without scrolling the outer wedding page.
  useEffect(() => {
    if (!activeStepId) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';

    if (mode === 'embedded') {
      if (selectionSource === 'card') return;
      const container = feedPaneRef.current;
      const targetCard = container?.querySelector<HTMLElement>(
        `[data-feed-step-id="${CSS.escape(activeStepId)}"]`
      );
      if (container && targetCard) {
        const containerRect = container.getBoundingClientRect();
        const cardRect = targetCard.getBoundingClientRect();
        const isAbove = cardRect.top < containerRect.top + 16;
        const isBelow = cardRect.bottom > containerRect.bottom - 16;
        if (isAbove || isBelow) {
          const targetTop =
            container.scrollTop +
            (cardRect.top - containerRect.top) -
            (container.clientHeight - cardRect.height) / 2;
          container.scrollTo({ top: Math.max(0, targetTop), behavior });
        }
      }
      return;
    }

    const grid = gridRef.current;
    const targetCard = grid?.querySelector<HTMLElement>(
      `[data-feed-step-id="${CSS.escape(activeStepId)}"]`
    );
    if (grid && targetCard) {
      const gridRect = grid.getBoundingClientRect();
      const cardRect = targetCard.getBoundingClientRect();
      const targetLeft =
        grid.scrollLeft +
        (cardRect.left - gridRect.left) -
        (grid.clientWidth - cardRect.width) / 2;
      grid.scrollTo({ left: Math.max(0, targetLeft), behavior });
    }
  }, [activeStepId, focusNonce, mode, selectionSource]);

  const tripTitle = trip?.tripTitle || 'Cap sur la Norvège';

  const content = (
    <>
      {loading && (
        <div className="hm-status-wrap">
          <StatusMessage message="Chargement…" />
        </div>
      )}

      {error && (
        <div className="hm-status-wrap">
          <StatusMessage variant="error" message={error} />
        </div>
      )}

      {trip && (
        <div className={`hm-split hm-split--${mode}`}>
          <div className="hm-split__map" aria-label="Carte de la Norvège">
            <NorwayMap
              steps={trip.steps}
              activeStepId={activeStepId}
              focusNonce={focusNonce}
              onSelectStep={onMapSelectStep}
              onResetSelection={onResetSelection}
              onReady={onMapReady}
            />
          </div>

          <div className="hm-split__feed" ref={feedPaneRef}>
            <div className="hm-split__feed-inner">
              <StepGrid
                steps={trip.steps}
                activeStepId={activeStepId}
                onSelectStep={onCardSelectStep}
                gridRef={gridRef}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (mode === 'fullscreen') {
    return (
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="hm-fullscreen honeymoon-scope"
        role="dialog"
        aria-modal="true"
        aria-label={`Notre voyage de noces — ${tripTitle}`}
      >
        <header className="hm-fullscreen__header">
          <div className="hm-fullscreen__header-inner">
            <button
              type="button"
              className="hm-fullscreen__back"
              onClick={onCloseFullscreen}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Retour</span>
            </button>

            <div className="hm-fullscreen__brand">
              <span className="hm-fullscreen__couple">Loïc &amp; Jeanne</span>
              <h2 className="hm-fullscreen__title">{tripTitle}</h2>
            </div>

            <button
              type="button"
              className="hm-fullscreen__close"
              onClick={onCloseFullscreen}
              aria-label="Fermer le plein écran"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="hm-fullscreen__body">{content}</div>
      </div>
    );
  }

  return <div className="hm-embedded honeymoon-scope">{content}</div>;
}

export default HoneymoonView;
