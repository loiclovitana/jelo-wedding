import { useEffect, useState } from 'react';
import type { TripData, TripDataInput, TripStep } from '../types/trip';
import { assetUrl } from '../utils/assets';

interface UseTripDataResult {
  trip: TripData | null;
  loading: boolean;
  error: string | null;
}

function normalizeSteps(rawSteps: TripDataInput['steps']): TripStep[] {
  const withOrder = rawSteps.map((step, index) => ({
    ...step,
    order: step.order ?? index + 1,
  }));

  withOrder.sort((a, b) => a.order - b.order);

  return withOrder.map((step, index) => ({
    ...step,
    order: index + 1,
    badge: step.badge ?? String(index + 1).padStart(2, '0'),
  }));
}

export function useTripData(enabled = true): UseTripDataResult {
  const [trip, setTrip] = useState<TripData | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadTrip() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(assetUrl('data/trip.json'), {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Impossible de charger l'itinéraire (HTTP ${response.status})`);
        }
        const data = (await response.json()) as TripDataInput;
        setTrip({
          ...data,
          steps: normalizeSteps(data.steps),
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : "Erreur lors du chargement de l'itinéraire.";
        setError(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadTrip();

    return () => {
      controller.abort();
    };
  }, [enabled]);

  return { trip, loading, error };
}
