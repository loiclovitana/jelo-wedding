import { useCallback, useEffect, useState } from 'react';
import type { TripStep } from '../types/trip';

const HASH_PREFIX = '#etape/';

export function parseStepIdFromHash(hash: string): string | null {
  const match = /^#\/?etape\/([^/?#]+)$/.exec(hash.trim());
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export function buildStepHash(stepId: string): string {
  return `${HASH_PREFIX}${encodeURIComponent(stepId)}`;
}

interface UseHashStepResult {
  activeStepId: string | null;
  selectStepById: (stepId: string | null) => void;
}

/**
 * Synchronizes the currently selected step ID with the URL hash (`#etape/<stepId>`),
 * while leaving unrelated wedding-page section hashes (e.g. `#honeymoon`) intact.
 */
export function useHashStep(steps: TripStep[] | undefined): UseHashStepResult {
  const [rawHashStepId, setRawHashStepId] = useState<string | null>(() =>
    parseStepIdFromHash(window.location.hash)
  );

  useEffect(() => {
    const syncFromLocation = () => {
      setRawHashStepId(parseStepIdFromHash(window.location.hash));
    };

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  const activeStepId =
    rawHashStepId && steps
      ? steps.some((step) => step.id === rawHashStepId)
        ? rawHashStepId
        : null
      : null;

  const selectStepById = useCallback((stepId: string | null) => {
    setRawHashStepId(stepId);

    const currentHash = window.location.hash;

    if (stepId) {
      const targetHash = buildStepHash(stepId);
      if (currentHash !== targetHash) {
        window.history.pushState({ stepId }, '', targetHash);
      }
      return;
    }

    if (parseStepIdFromHash(currentHash) !== null) {
      window.history.pushState(
        { stepId: null },
        '',
        `${window.location.pathname}${window.location.search}#honeymoon`
      );
    }
  }, []);

  return { activeStepId, selectStepById };
}
