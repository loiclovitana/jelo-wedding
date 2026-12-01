import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Map } from 'lucide-react';
import { parseStepIdFromHash, useHashStep } from '../../hooks/useHashStep';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTripData } from '../../hooks/useTripData';
import type { TripStep } from '../../types/trip';
import { assetUrl } from '../../utils/assets';
import { HoneymoonView } from './HoneymoonView';
import './HoneymoonSection.css';

const DESKTOP_MEDIA_QUERY = '(min-width: 960px)';

export function HoneymoonSection() {
  const { trip, loading, error } = useTripData();
  const { activeStepId, selectStepById } = useHashStep(trip?.steps);
  const isDesktop = useMediaQuery(DESKTOP_MEDIA_QUERY);

  const [focusNonce, setFocusNonce] = useState<number>(0);
  const [selectionSource, setSelectionSource] = useState<'map' | 'card' | 'hash'>('hash');
  const [isFullscreenOpen, setIsFullscreenOpen] = useState<boolean>(false);

  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const handledInitialHashRef = useRef<boolean>(false);

  // If the page is loaded directly with an `#etape/<id>` hash, bring the honeymoon map into view.
  useEffect(() => {
    if (handledInitialHashRef.current || !trip) return;
    handledInitialHashRef.current = true;

    const initialStepId = parseStepIdFromHash(window.location.hash);
    if (!initialStepId) return;

    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      sectionRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else {
      setIsFullscreenOpen(true);
    }
  }, [trip]);

  // Automatically exit mobile fullscreen modal if viewport grows to desktop width.
  useEffect(() => {
    if (isDesktop && isFullscreenOpen) {
      setIsFullscreenOpen(false);
    }
  }, [isDesktop, isFullscreenOpen]);

  // Lock background page scroll and allow Escape key to close mobile fullscreen.
  useEffect(() => {
    if (!isFullscreenOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullscreenOpen(false);
        requestAnimationFrame(() => {
          triggerButtonRef.current?.focus();
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreenOpen]);

  const handleMapSelectStep = useCallback(
    (step: TripStep) => {
      setSelectionSource('map');
      selectStepById(step.id);
      setFocusNonce((prev) => prev + 1);
    },
    [selectStepById]
  );

  const handleCardSelectStep = useCallback(
    (step: TripStep) => {
      setSelectionSource('card');
      selectStepById(step.id);
      setFocusNonce((prev) => prev + 1);
    },
    [selectStepById]
  );

  const handleResetSelection = useCallback(() => {
    setSelectionSource('map');
    selectStepById(null);
  }, [selectStepById]);

  const handleOpenFullscreen = useCallback(() => {
    setIsFullscreenOpen(true);
  }, []);

  const handleCloseFullscreen = useCallback(() => {
    setIsFullscreenOpen(false);
    requestAnimationFrame(() => {
      triggerButtonRef.current?.focus();
    });
  }, []);

  const tripTitle = trip?.tripTitle || 'Cap sur la Norvège';

  return (
    <section
      id="honeymoon"
      ref={sectionRef}
      className="wedding-section"
      aria-labelledby="honeymoon-title"
    >
      <div className="container">
        <div className="section-header reveal">
          <h2 id="honeymoon-title">Notre voyage de noces</h2>
          <div className="divider-container">
            <img src={assetUrl('resources/divider1.png')} alt="" className="divider-deco" />
            <img src={assetUrl('resources/divider2.png')} alt="" className="divider-deco" />
          </div>
          <p>{tripTitle}</p>
        </div>
      </div>

      {isDesktop ? (
        <div className="honeymoon-desktop-container">
          <div className="honeymoon-frame">
            <HoneymoonView
              trip={trip}
              loading={loading}
              error={error}
              activeStepId={activeStepId}
              focusNonce={focusNonce}
              selectionSource={selectionSource}
              mode="embedded"
              onMapSelectStep={handleMapSelectStep}
              onCardSelectStep={handleCardSelectStep}
              onResetSelection={handleResetSelection}
            />
          </div>
        </div>
      ) : (
        <div className="container honeymoon-mobile-launcher">
          <button
            ref={triggerButtonRef}
            type="button"
            className="honeymoon-mobile-btn"
            onClick={handleOpenFullscreen}
          >
            <Map size={18} aria-hidden="true" />
            <span>Ouvrir la carte en plein écran</span>
          </button>
        </div>
      )}

      {!isDesktop &&
        isFullscreenOpen &&
        createPortal(
          <HoneymoonView
            trip={trip}
            loading={loading}
            error={error}
            activeStepId={activeStepId}
            focusNonce={focusNonce}
            selectionSource={selectionSource}
            mode="fullscreen"
            onMapSelectStep={handleMapSelectStep}
            onCardSelectStep={handleCardSelectStep}
            onResetSelection={handleResetSelection}
            onCloseFullscreen={handleCloseFullscreen}
          />,
          document.body
        )}
    </section>
  );
}
