import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { parseStepIdFromHash, useHashStep } from '../../hooks/useHashStep';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTripData } from '../../hooks/useTripData';
import type { TripStep } from '../../types/trip';
import { assetUrl } from '../../utils/assets';
import { preloadHoneymoonAssets } from '../../utils/loadScheduler';
import './HoneymoonSection.css';

const DESKTOP_MEDIA_QUERY = '(min-width: 960px)';

const LazyHoneymoonView = lazy(() => import('./HoneymoonView'));

interface HoneymoonSectionProps {
  shouldLoad: boolean;
  onRequestLoad: () => void;
  onReady: () => void;
}

export function HoneymoonSection({
  shouldLoad,
  onRequestLoad,
  onReady,
}: HoneymoonSectionProps) {
  const { trip, loading, error } = useTripData(shouldLoad);
  const { activeStepId, selectStepById } = useHashStep(trip?.steps);
  const isDesktop = useMediaQuery(DESKTOP_MEDIA_QUERY);

  const [focusNonce, setFocusNonce] = useState<number>(0);
  const [selectionSource, setSelectionSource] = useState<'map' | 'card' | 'hash'>('hash');
  const [isFullscreenOpen, setIsFullscreenOpen] = useState<boolean>(false);

  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const handledInitialHashRef = useRef<boolean>(false);
  const readyNotifiedRef = useRef<boolean>(false);

  const notifyReady = useCallback(() => {
    if (readyNotifiedRef.current) return;
    readyNotifiedRef.current = true;
    onReady();
  }, [onReady]);

  // If the user scrolls close to the honeymoon section before Stage 1 completes,
  // prioritize starting Stage 2 immediately.
  useEffect(() => {
    if (shouldLoad) return;
    const section = sectionRef.current;
    if (!section || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          onRequestLoad();
        }
      },
      { rootMargin: '250px 0px' }
    );

    observer.observe(section);
    return () => {
      observer.disconnect();
    };
  }, [shouldLoad, onRequestLoad]);

  // Preload honeymoon-only fonts and tile server preconnect when Stage 2 begins.
  useEffect(() => {
    if (!shouldLoad) return;
    preloadHoneymoonAssets();
  }, [shouldLoad]);

  // Signal Stage 2 readiness on mobile (after lightweight trip.json loads) or on error/empty trip.
  useEffect(() => {
    if (!shouldLoad || readyNotifiedRef.current) return;
    if (error || (trip && trip.steps.length === 0)) {
      notifyReady();
      return;
    }
    if (!isDesktop && !loading) {
      notifyReady();
    }
  }, [shouldLoad, isDesktop, loading, error, trip, notifyReady]);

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
    onRequestLoad();
    setIsFullscreenOpen(true);
  }, [onRequestLoad]);

  const handleCloseFullscreen = useCallback(() => {
    setIsFullscreenOpen(false);
    requestAnimationFrame(() => {
      triggerButtonRef.current?.focus();
    });
  }, []);

  const tripTitle = trip?.tripTitle || 'Cap sur la Norvège';

  const loadingFallback = (
    <div className="honeymoon-placeholder" role="status" aria-live="polite">
      <span>Chargement de la carte…</span>
    </div>
  );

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
            <img
              src={assetUrl('resources/divider1.webp')}
              alt=""
              width={110}
              height={23}
              loading="lazy"
              decoding="async"
              className="divider-deco"
            />
            <img
              src={assetUrl('resources/divider2.webp')}
              alt=""
              width={110}
              height={35}
              loading="lazy"
              decoding="async"
              className="divider-deco"
            />
          </div>
          <p>{tripTitle}</p>
        </div>
      </div>

      {isDesktop ? (
        <div className="honeymoon-desktop-container">
          <div className="honeymoon-frame">
            {shouldLoad ? (
              <Suspense fallback={loadingFallback}>
                <LazyHoneymoonView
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
                  onMapReady={notifyReady}
                />
              </Suspense>
            ) : (
              loadingFallback
            )}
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
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />
              <path d="M15 5.764v15" />
              <path d="M9 3.236v15" />
            </svg>
            <span>Ouvrir la carte en plein écran</span>
          </button>
        </div>
      )}

      {!isDesktop &&
        isFullscreenOpen &&
        createPortal(
          <Suspense
            fallback={
              <div
                className="honeymoon-fullscreen-fallback"
                role="dialog"
                aria-modal="true"
                aria-label={`Notre voyage de noces — ${tripTitle}`}
              >
                <button
                  type="button"
                  className="honeymoon-fullscreen-fallback__close"
                  onClick={handleCloseFullscreen}
                >
                  Fermer
                </button>
                <span>Chargement de la carte…</span>
              </div>
            }
          >
            <LazyHoneymoonView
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
            />
          </Suspense>,
          document.body
        )}
    </section>
  );
}
