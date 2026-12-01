export type TransportMode = 'plane' | 'ferry' | 'car';

/** Raw step shape stored in public/data/trip.json. */
export interface TripStepInput {
  id: string;
  order?: number;
  badge?: string;
  title: string;
  /** Short description displayed under the step name. */
  subtitle?: string | null;
  /** [latitude, longitude] */
  coordinates: [number, number];
  zoom: number;
  transportFromPrevious?: TransportMode | null;
  /** Optional departure transport after the final step (e.g. return flight). */
  transportDeparture?: TransportMode | null;
  /** Relative path under public/ for the step photograph, e.g. "photos/trondheim.webp". */
  photo?: string | null;
  photoAlt?: string | null;
}

/** Normalized runtime step with guaranteed sequential order and zero-padded badge. */
export interface TripStep extends TripStepInput {
  order: number;
  badge: string;
}

export interface TripDataInput {
  tripTitle: string;
  weddingSiteUrl: string;
  steps: TripStepInput[];
}

export interface TripData {
  tripTitle: string;
  weddingSiteUrl: string;
  steps: TripStep[];
}
