import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed } from 'lucide-react';
import type { TransportMode, TripStep } from '../../types/trip';
import { isConstrainedConnection } from '../../utils/loadScheduler';
import './NorwayMap.css';

interface NorwayMapProps {
  steps: TripStep[];
  activeStepId: string | null;
  focusNonce?: number;
  onSelectStep: (step: TripStep) => void;
  onResetSelection?: () => void;
  onReady?: () => void;
}

const BASE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const REFERENCE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}';
const TILE_ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, HERE, Garmin, OpenStreetMap contributors';

const DEFAULT_CENTER: [number, number] = [62.0, 8.2];
const DEFAULT_ZOOM = 6;
const FIT_PADDING: [number, number] = [44, 44];
const MIN_TRANSPORT_SEGMENT_PX = 54;
const OVERVIEW_CENTER_TOLERANCE_PX = 12;
const OVERVIEW_ZOOM_TOLERANCE = 0.15;

function sampleQuadraticCurve(
  start: [number, number],
  control: [number, number],
  end: [number, number],
  segments = 28
): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const inv = 1 - t;
    const lat = inv * inv * start[0] + 2 * inv * t * control[0] + t * t * end[0];
    const lng = inv * inv * start[1] + 2 * inv * t * control[1] + t * t * end[1];
    points.push([lat, lng]);
  }
  return points;
}

function getCurvePointAndBearing(
  start: [number, number],
  control: [number, number],
  end: [number, number],
  t: number
): { point: [number, number]; bearingDeg: number } {
  const inv = 1 - t;
  const lat = inv * inv * start[0] + 2 * inv * t * control[0] + t * t * end[0];
  const lng = inv * inv * start[1] + 2 * inv * t * control[1] + t * t * end[1];

  const dLat = 2 * inv * (control[0] - start[0]) + 2 * t * (end[0] - control[0]);
  const dLng = 2 * inv * (control[1] - start[1]) + 2 * t * (end[1] - control[1]);

  const cosLat = Math.cos((lat * Math.PI) / 180);
  const bearingDeg = (Math.atan2(dLng * cosLat, dLat) * 180) / Math.PI;

  return { point: [lat, lng], bearingDeg };
}

function getArrivalFlightArc(step: TripStep): {
  start: [number, number];
  control: [number, number];
  end: [number, number];
} {
  const [lat, lng] = step.coordinates;
  return {
    start: [lat + 0.52, lng + 1.45],
    control: [lat + 0.48, lng + 0.45],
    end: [lat, lng],
  };
}

function getDepartureFlightArc(step: TripStep): {
  start: [number, number];
  control: [number, number];
  end: [number, number];
} {
  const [lat, lng] = step.coordinates;
  return {
    start: [lat, lng],
    control: [lat - 0.52, lng - 0.08],
    end: [lat - 0.78, lng + 1.15],
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTransportMeta(mode: TransportMode): { label: string; svg: string } {
  switch (mode) {
    case 'plane':
      return {
        label: 'Arrivée en avion',
        svg: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>',
      };
    case 'ferry':
      return {
        label: 'Traversée en ferry',
        svg: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/><path d="M4 17 2.5 12h19L20 17"/><path d="M6 12V7h12v5"/><path d="M9 7V4h6v3"/></svg>',
      };
    case 'car':
      return {
        label: 'Trajet en voiture',
        svg: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2.3-4.6A2 2 0 0 0 13.9 4H10a2 2 0 0 0-1.8 1.4L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>',
      };
  }
}

function createStampIcon(step: TripStep, isActive: boolean): L.DivIcon {
  const safeBadge = escapeHtml(step.badge);
  const safeTitle = escapeHtml(step.title);

  return L.divIcon({
    className: `norway-pin${isActive ? ' norway-pin--active' : ''}`,
    html: `
      <div class="norway-pin__inner">
        <div class="norway-pin__stamp">
          <span class="norway-pin__stamp-label">Étape</span>
          <span class="norway-pin__stamp-num">${safeBadge}</span>
        </div>
        <span class="norway-pin__dot" aria-hidden="true"></span>
        <span class="norway-pin__caption">${safeTitle}</span>
      </div>
    `,
    iconSize: [52, 62],
    iconAnchor: [26, 46],
  });
}

function createTransportIcon(
  mode: TransportMode,
  rotationDeg = 0,
  customLabel?: string
): L.DivIcon {
  const { label, svg } = getTransportMeta(mode);
  const resolvedLabel = customLabel ?? label;

  if (mode === 'plane') {
    return L.divIcon({
      className: 'norway-transport norway-transport--plane',
      html: `<span class="norway-transport__plane" title="${escapeHtml(resolvedLabel)}" aria-label="${escapeHtml(resolvedLabel)}" style="transform: rotate(${rotationDeg.toFixed(1)}deg)"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg></span>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  }

  return L.divIcon({
    className: `norway-transport norway-transport--${mode}`,
    html: `<span class="norway-transport__badge" title="${escapeHtml(resolvedLabel)}" aria-label="${escapeHtml(resolvedLabel)}">${svg}</span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

interface TransportSegmentMarker {
  marker: L.Marker;
  from: [number, number];
  to: [number, number];
  alwaysVisible?: boolean;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function NorwayMap({
  steps,
  activeStepId,
  focusNonce = 0,
  onSelectStep,
  onResetSelection,
  onReady,
}: NorwayMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const transportMarkersRef = useRef<TransportSegmentMarker[]>([]);
  const hasFittedBoundsRef = useRef<boolean>(false);
  const overviewViewRef = useRef<{ center: L.LatLng; zoom: number } | null>(null);
  const isFittingOverviewRef = useRef<boolean>(false);
  const cancelOverviewFitRef = useRef<(() => void) | null>(null);

  const [isViewMoved, setIsViewMoved] = useState<boolean>(false);

  const onSelectStepRef = useRef(onSelectStep);
  onSelectStepRef.current = onSelectStep;

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  const activeStepIdRef = useRef(activeStepId);
  activeStepIdRef.current = activeStepId;

  const evaluateViewMoved = useCallback((map: L.Map) => {
    if (isFittingOverviewRef.current) return;
    const overview = overviewViewRef.current;
    if (!overview) return;

    const zoomDiff = Math.abs(map.getZoom() - overview.zoom);
    const currentCenterPt = map.latLngToContainerPoint(map.getCenter());
    const overviewCenterPt = map.latLngToContainerPoint(overview.center);
    const centerOffsetPx = Math.hypot(
      currentCenterPt.x - overviewCenterPt.x,
      currentCenterPt.y - overviewCenterPt.y
    );

    const moved =
      zoomDiff > OVERVIEW_ZOOM_TOLERANCE || centerOffsetPx > OVERVIEW_CENTER_TOLERANCE_PX;
    setIsViewMoved((prev) => (prev === moved ? prev : moved));
  }, []);

  const updateTransportVisibility = useCallback((map: L.Map) => {
    for (const item of transportMarkersRef.current) {
      const el = item.marker.getElement();
      if (!el) continue;
      if (item.alwaysVisible) {
        el.classList.remove('norway-transport--hidden');
        continue;
      }
      const p1 = map.latLngToContainerPoint(item.from);
      const p2 = map.latLngToContainerPoint(item.to);
      const distance = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      el.classList.toggle('norway-transport--hidden', distance < MIN_TRANSPORT_SEGMENT_PX);
    }
  }, []);

  const fitAllSteps = useCallback((map: L.Map, animate: boolean) => {
    const currentSteps = stepsRef.current;
    if (currentSteps.length === 0) return;

    const boundPoints: [number, number][] = currentSteps.map((step) => step.coordinates);

    const firstStep = currentSteps[0];
    if (firstStep?.transportFromPrevious === 'plane') {
      const arrival = getArrivalFlightArc(firstStep);
      boundPoints.push(arrival.start, arrival.control);
    }

    const lastStep = currentSteps[currentSteps.length - 1];
    if (
      lastStep &&
      (lastStep.transportDeparture === 'plane' ||
        (currentSteps.length > 1 && firstStep?.transportFromPrevious === 'plane'))
    ) {
      const departure = getDepartureFlightArc(lastStep);
      boundPoints.push(departure.control, departure.end);
    }

    const bounds = L.latLngBounds(boundPoints);
    if (!bounds.isValid()) return;

    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 960;
    const shouldAnimate = animate && !prefersReducedMotion();

    cancelOverviewFitRef.current?.();
    isFittingOverviewRef.current = true;
    setIsViewMoved(false);

    let settled = false;
    const finalizeOverview = () => {
      if (settled) return;
      settled = true;
      cancelOverviewFitRef.current = null;
      if (!overviewViewRef.current || !shouldAnimate) {
        overviewViewRef.current = {
          center: map.getCenter(),
          zoom: map.getZoom(),
        };
      }
      isFittingOverviewRef.current = false;
      evaluateViewMoved(map);
    };

    if (shouldAnimate) {
      const handleMoveEnd = () => {
        window.clearTimeout(fallbackTimer);
        finalizeOverview();
      };
      const fallbackTimer = window.setTimeout(() => {
        map.off('moveend', handleMoveEnd);
        finalizeOverview();
      }, 950);

      map.once('moveend', handleMoveEnd);
      cancelOverviewFitRef.current = () => {
        settled = true;
        window.clearTimeout(fallbackTimer);
        map.off('moveend', handleMoveEnd);
        isFittingOverviewRef.current = false;
        cancelOverviewFitRef.current = null;
      };
    }

    map.fitBounds(bounds, {
      ...(isMobileViewport
        ? {
            paddingTopLeft: [36, 56] as [number, number],
            paddingBottomRight: [36, 136] as [number, number],
          }
        : { padding: FIT_PADDING }),
      maxZoom: 8,
      animate: shouldAnimate,
      duration: 0.7,
    });
    hasFittedBoundsRef.current = true;

    if (!shouldAnimate) {
      finalizeOverview();
    }
  }, [evaluateViewMoved]);

  // 1. Initialize & cleanly tear down Leaflet map instance (React 19 StrictMode safe)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 4,
      maxZoom: 15,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    mapRef.current = map;
    hasFittedBoundsRef.current = false;

    // Fit the initial view BEFORE attaching tile layers so Leaflet does not fetch
    // and immediately discard a first batch of tiles at DEFAULT_CENTER/DEFAULT_ZOOM.
    if (
      container.clientWidth > 0 &&
      container.clientHeight > 0 &&
      stepsRef.current.length > 0
    ) {
      const activeId = activeStepIdRef.current;
      const active = activeId
        ? stepsRef.current.find((step) => step.id === activeId)
        : null;

      if (active) {
        map.setView(active.coordinates, Math.min(active.zoom, 10), { animate: false });
        hasFittedBoundsRef.current = true;
      } else {
        fitAllSteps(map, false);
      }
    }

    const tileBuffer = isConstrainedConnection() ? 0 : 1;

    const baseLayer = L.tileLayer(BASE_TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 16,
      keepBuffer: tileBuffer,
      updateWhenIdle: true,
      updateWhenZooming: false,
    }).addTo(map);

    const referenceLayer = L.tileLayer(REFERENCE_TILE_URL, {
      maxZoom: 16,
      opacity: 0.85,
      pane: 'tilePane',
      keepBuffer: tileBuffer,
      updateWhenIdle: true,
      updateWhenZooming: false,
    }).addTo(map);

    let readySignaled = false;
    let baseLoaded = false;
    let referenceLoaded = false;

    const signalMapReady = () => {
      if (readySignaled) return;
      readySignaled = true;
      window.clearTimeout(readyFallbackTimer);
      onReadyRef.current?.();
    };

    const handleBaseLoad = () => {
      baseLoaded = true;
      if (referenceLoaded) signalMapReady();
    };
    const handleReferenceLoad = () => {
      referenceLoaded = true;
      if (baseLoaded) signalMapReady();
    };

    baseLayer.once('load', handleBaseLoad);
    referenceLayer.once('load', handleReferenceLoad);
    const readyFallbackTimer = window.setTimeout(signalMapReady, 4000);

    const routeLayer = L.layerGroup().addTo(map);
    const markersLayer = L.layerGroup().addTo(map);

    routeLayerRef.current = routeLayer;
    markersLayerRef.current = markersLayer;

    const handleZoomEnd = () => {
      updateTransportVisibility(map);
      evaluateViewMoved(map);
    };
    const handleMove = () => {
      evaluateViewMoved(map);
    };
    const handleDragStart = () => {
      cancelOverviewFitRef.current?.();
    };

    map.on('zoomend', handleZoomEnd);
    map.on('zoom', handleMove);
    map.on('move', handleMove);
    map.on('moveend', handleMove);
    map.on('dragstart', handleDragStart);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;

      map.invalidateSize({ animate: false });

      if (!hasFittedBoundsRef.current && stepsRef.current.length > 0) {
        const activeId = activeStepIdRef.current;
        const active = activeId
          ? stepsRef.current.find((step) => step.id === activeId)
          : null;

        if (active) {
          map.setView(active.coordinates, Math.min(active.zoom, 10), { animate: false });
          hasFittedBoundsRef.current = true;
        } else {
          fitAllSteps(map, false);
        }
      }
      updateTransportVisibility(map);
    });
    resizeObserver.observe(container);

    return () => {
      readySignaled = true;
      window.clearTimeout(readyFallbackTimer);
      baseLayer.off('load', handleBaseLoad);
      referenceLayer.off('load', handleReferenceLoad);
      cancelOverviewFitRef.current?.();
      resizeObserver.disconnect();
      map.off('zoomend', handleZoomEnd);
      map.off('zoom', handleMove);
      map.off('move', handleMove);
      map.off('moveend', handleMove);
      map.off('dragstart', handleDragStart);
      markersByIdRef.current.clear();
      transportMarkersRef.current = [];
      routeLayerRef.current = null;
      markersLayerRef.current = null;
      mapRef.current = null;
      overviewViewRef.current = null;
      isFittingOverviewRef.current = false;
      hasFittedBoundsRef.current = false;
      map.remove();
    };
  }, [fitAllSteps, updateTransportVisibility, evaluateViewMoved]);

  // 2. Render route polyline, transport indicators, and step stamp markers when steps change
  useEffect(() => {
    const map = mapRef.current;
    const routeLayer = routeLayerRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !routeLayer || !markersLayer) return;

    routeLayer.clearLayers();
    markersLayer.clearLayers();
    markersByIdRef.current.clear();
    transportMarkersRef.current = [];

    if (steps.length === 0) return;

    const coordinates = steps.map((step) => step.coordinates);

    L.polyline(coordinates, {
      color: 'rgba(255, 255, 255, 0.82)',
      weight: 5.5,
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(routeLayer);

    L.polyline(coordinates, {
      color: '#bf1717',
      weight: 2.5,
      opacity: 0.86,
      dashArray: '5 8',
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(routeLayer);

    const firstStep = steps[0];
    if (firstStep && firstStep.transportFromPrevious === 'plane') {
      const { start, control, end } = getArrivalFlightArc(firstStep);
      const curvePoints = sampleQuadraticCurve(start, control, end);
      const { point: planePos, bearingDeg } = getCurvePointAndBearing(start, control, end, 0.45);

      L.polyline(curvePoints, {
        color: 'rgba(255, 255, 255, 0.78)',
        weight: 4.5,
        opacity: 0.85,
        lineCap: 'round',
        interactive: false,
      }).addTo(routeLayer);

      L.polyline(curvePoints, {
        color: '#bf1717',
        weight: 2.2,
        opacity: 0.72,
        dashArray: '1 7',
        lineCap: 'round',
        interactive: false,
      }).addTo(routeLayer);

      const arrivalPlaneMarker = L.marker(planePos, {
        icon: createTransportIcon('plane', bearingDeg, 'Vol aller'),
        interactive: false,
        keyboard: false,
        zIndexOffset: -40,
      }).addTo(routeLayer);

      transportMarkersRef.current.push({
        marker: arrivalPlaneMarker,
        from: start,
        to: end,
        alwaysVisible: true,
      });
    }

    const lastStep = steps[steps.length - 1];
    if (
      lastStep &&
      (lastStep.transportDeparture === 'plane' ||
        (steps.length > 1 && firstStep?.transportFromPrevious === 'plane'))
    ) {
      const { start, control, end } = getDepartureFlightArc(lastStep);
      const curvePoints = sampleQuadraticCurve(start, control, end);
      const { point: planePos, bearingDeg } = getCurvePointAndBearing(start, control, end, 0.92);

      L.polyline(curvePoints, {
        color: 'rgba(255, 255, 255, 0.78)',
        weight: 4.5,
        opacity: 0.85,
        lineCap: 'round',
        interactive: false,
      }).addTo(routeLayer);

      L.polyline(curvePoints, {
        color: '#bf1717',
        weight: 2.2,
        opacity: 0.72,
        dashArray: '1 7',
        lineCap: 'round',
        interactive: false,
      }).addTo(routeLayer);

      const departurePlaneMarker = L.marker(planePos, {
        icon: createTransportIcon('plane', bearingDeg, 'Vol retour'),
        interactive: false,
        keyboard: false,
        zIndexOffset: -40,
      }).addTo(routeLayer);

      transportMarkersRef.current.push({
        marker: departurePlaneMarker,
        from: start,
        to: end,
        alwaysVisible: true,
      });
    }

    for (let i = 1; i < steps.length; i += 1) {
      const prevStep = steps[i - 1];
      const currStep = steps[i];
      if (!prevStep || !currStep) continue;

      const mode: TransportMode = currStep.transportFromPrevious ?? 'car';
      const midpoint: [number, number] = [
        (prevStep.coordinates[0] + currStep.coordinates[0]) / 2,
        (prevStep.coordinates[1] + currStep.coordinates[1]) / 2,
      ];

      const badgeMarker = L.marker(midpoint, {
        icon: createTransportIcon(mode),
        interactive: false,
        keyboard: false,
        zIndexOffset: -60,
      }).addTo(routeLayer);

      transportMarkersRef.current.push({
        marker: badgeMarker,
        from: prevStep.coordinates,
        to: currStep.coordinates,
      });
    }

    for (const step of steps) {
      const isActive = step.id === activeStepIdRef.current;
      const marker = L.marker(step.coordinates, {
        icon: createStampIcon(step, isActive),
        title: `Étape ${step.badge} — ${step.title}`,
        alt: `Étape ${step.badge} — ${step.title}`,
        zIndexOffset: isActive ? 600 : step.order * 10,
      });

      marker.on('click', () => {
        onSelectStepRef.current(step);
      });

      marker.addTo(markersLayer);
      markersByIdRef.current.set(step.id, marker);
    }

    const size = map.getSize();
    if (size.x > 0 && size.y > 0) {
      if (!hasFittedBoundsRef.current) {
        const active = activeStepIdRef.current
          ? steps.find((step) => step.id === activeStepIdRef.current)
          : null;

        if (active) {
          map.setView(active.coordinates, Math.min(active.zoom, 10), { animate: false });
          hasFittedBoundsRef.current = true;
        } else {
          fitAllSteps(map, false);
        }
      }
      updateTransportVisibility(map);
    }
  }, [steps, fitAllSteps, updateTransportVisibility]);

  // 3. Sync active marker styling and smooth flyTo when activeStepId or focusNonce changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || steps.length === 0) return;

    for (const step of steps) {
      const marker = markersByIdRef.current.get(step.id);
      if (!marker) continue;
      const isActive = step.id === activeStepId;
      marker.setIcon(createStampIcon(step, isActive));
      marker.setZIndexOffset(isActive ? 600 : step.order * 10);
    }

    const size = map.getSize();
    if (size.x <= 0 || size.y <= 0) return;

    const reduceMotion = prefersReducedMotion();

    if (activeStepId) {
      const target = steps.find((step) => step.id === activeStepId);
      if (target) {
        cancelOverviewFitRef.current?.();
        const targetZoom = Math.min(Math.max(target.zoom, 8), 10);
        if (reduceMotion) {
          map.setView(target.coordinates, targetZoom, { animate: false });
        } else {
          map.flyTo(target.coordinates, targetZoom, {
            duration: 0.9,
            easeLinearity: 0.25,
          });
        }
        hasFittedBoundsRef.current = true;
      }
    } else if (hasFittedBoundsRef.current && !isFittingOverviewRef.current) {
      fitAllSteps(map, true);
    }
  }, [activeStepId, focusNonce, steps, fitAllSteps]);

  const handleResetView = () => {
    const map = mapRef.current;
    if (map) {
      fitAllSteps(map, true);
    }
    onResetSelection?.();
  };

  const showResetButton = Boolean(activeStepId) || isViewMoved;

  return (
    <div className="norway-map">
      <div
        ref={containerRef}
        className="norway-map__canvas"
        role="region"
        aria-label="Carte interactive de notre itinéraire en Norvège"
      />

      {showResetButton && (
        <div className="norway-map__overlay-bottom-right">
          <button
            type="button"
            className="norway-map__reset-btn"
            onClick={handleResetView}
            aria-label="Recentrer sur la vue d'ensemble de la Norvège"
          >
            <LocateFixed size={16} strokeWidth={1.9} aria-hidden="true" />
            <span>Vue d&apos;ensemble</span>
          </button>
        </div>
      )}
    </div>
  );
}
