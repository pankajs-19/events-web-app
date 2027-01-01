import 'maplibre-gl/dist/maplibre-gl.css';

import {
  Map as MapLibreMap,
  Marker as MapLibreMarker,
  setWorkerUrl,
  type MapMouseEvent,
} from 'maplibre-gl';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { StyleSheet, View } from 'react-native';

import { Palette } from '@/theme/tokens';
import type { BoundingBox, MapCameraTarget, MapMarkerItem } from '@/types/map';
import type {
  FitBoundsPadding,
  MapCanvasHandle,
  MapCanvasProps,
} from './MapCanvas.types';

const USER_PULSE_STYLE_ID = 'map-explorer-user-pulse-style';

function ensureCustomStylesheet() {
  if (typeof document === 'undefined') return;
  let style = document.getElementById(USER_PULSE_STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = USER_PULSE_STYLE_ID;
    document.head.appendChild(style);
  }
  style.textContent = `
    html, body, #root {
      width: 100%;
      max-width: 100%;
      height: 100%;
      height: 100dvh;
      margin: 0;
      padding: 0;
      overflow: hidden;
      overscroll-behavior: none;
    }
    @keyframes mapExplorerPulse {
      0% { transform: scale(0.75); opacity: 0.72; }
      70% { transform: scale(2.2); opacity: 0; }
      100% { transform: scale(2.2); opacity: 0; }
    }
    @keyframes mapExplorerSpotPulse {
      0% { transform: scale(0.92); opacity: 0.5; }
      75% { transform: scale(1.8); opacity: 0; }
      100% { transform: scale(1.8); opacity: 0; }
    }
    /* Never apply transform to the outer MapLibre marker element (MapLibre uses inline transform for positioning). */
    .map-marker-host:hover {
      z-index: 45 !important;
    }
    .map-marker-host:hover .map-marker-inner {
      transform: scale(1.07);
    }
    .map-marker-tooltip {
      opacity: 0;
      pointer-events: none;
      transition: opacity 140ms ease;
    }
    .map-marker-host:hover .map-marker-tooltip {
      opacity: 1;
    }
  `;
}

/**
 * Editorial circular photo-icon event pin (matching social-map style):
 *  - Circular event photo thumbnail with crisp white border + tiny calendar corner badge
 *  - Clean 3-line editorial label floating to the right (group name, event title, date)
 *  - Scales cleanly in place on hover + reveals "<creator> invited you to join" tooltip
 */
function createEventIconMarkerElement(
  marker: MapMarkerItem,
  isSelected: boolean
): HTMLDivElement {
  ensureCustomStylesheet();

  const size = isSelected ? 48 : 42;
  const host = document.createElement('div');
  host.className = 'map-marker-host';
  // Do NOT set position: relative here — MapLibre's .maplibregl-marker requires position: absolute; top: 0; left: 0.
  host.style.cursor = 'pointer';
  host.style.zIndex = isSelected ? '38' : '12';
  host.style.fontFamily =
    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  // Inner scalable wrapper so MapLibre's root translate(X, Y) is never disturbed
  const inner = document.createElement('div');
  inner.className = 'map-marker-inner';
  inner.style.display = 'flex';
  inner.style.alignItems = 'center';
  inner.style.gap = '8px';
  inner.style.transformOrigin = `${size / 2}px center`;
  inner.style.transition = 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)';

  // Hover tooltip ("Arjun invited you to join") floating cleanly above the circle in frosted dark glass
  if (marker.hoverText) {
    const tooltip = document.createElement('div');
    tooltip.className = 'map-marker-tooltip';
    tooltip.textContent = marker.hoverText;
    tooltip.style.position = 'absolute';
    tooltip.style.bottom = 'calc(100% + 8px)';
    tooltip.style.left = '0';
    tooltip.style.whiteSpace = 'nowrap';
    tooltip.style.backgroundColor = 'rgba(17, 17, 19, 0.68)';
    tooltip.style.backgroundImage =
      'linear-gradient(145deg, rgba(255,255,255,0.18) 0%, rgba(17,17,19,0.58) 50%, rgba(255,255,255,0.08) 100%)';
    tooltip.style.backdropFilter = 'blur(24px) saturate(185%)';
    tooltip.style.border = '1px solid rgba(255, 255, 255, 0.26)';
    tooltip.style.color = '#FFFFFF';
    tooltip.style.fontSize = '11.5px';
    tooltip.style.fontWeight = '600';
    tooltip.style.padding = '5px 11px';
    tooltip.style.borderRadius = '9999px';
    tooltip.style.boxShadow =
      '0 10px 26px rgba(0, 0, 0, 0.28), inset 1px 1px 0 rgba(255, 255, 255, 0.28), inset -1px -1px 0 rgba(255, 255, 255, 0.08)';
    host.appendChild(tooltip);
  }

  // Circular photo avatar wrapper
  const avatarWrap = document.createElement('div');
  avatarWrap.style.position = 'relative';
  avatarWrap.style.width = `${size}px`;
  avatarWrap.style.height = `${size}px`;
  avatarWrap.style.flexShrink = '0';

  if (isSelected) {
    const pulse = document.createElement('div');
    pulse.style.position = 'absolute';
    pulse.style.inset = '-4px';
    pulse.style.borderRadius = '9999px';
    pulse.style.backgroundColor = 'rgba(200, 125, 40, 0.34)';
    pulse.style.animation = 'mapExplorerSpotPulse 2s ease-out infinite';
    avatarWrap.appendChild(pulse);
  }

  const circle = document.createElement('div');
  circle.style.position = 'relative';
  circle.style.width = `${size}px`;
  circle.style.height = `${size}px`;
  circle.style.borderRadius = '9999px';
  circle.style.overflow = 'hidden';
  circle.style.backgroundColor = Palette.obsidianSoft;
  circle.style.border = isSelected
    ? `3px solid ${Palette.accentWarm}`
    : '2.5px solid #FFFFFF';
  circle.style.boxShadow = isSelected
    ? '0 8px 22px rgba(17, 17, 19, 0.32), 0 0 0 2px #FFFFFF'
    : '0 4px 14px rgba(17, 17, 19, 0.22)';

  if (marker.imageUrl) {
    const img = document.createElement('img');
    img.src = marker.imageUrl;
    img.alt = marker.title ?? 'Event';
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = 'cover';
    img.style.display = 'block';
    circle.appendChild(img);
  }

  // Corner micro-badge (calendar glyph) in top-right of the circle
  const cornerBadge = document.createElement('div');
  cornerBadge.style.position = 'absolute';
  cornerBadge.style.top = '-2px';
  cornerBadge.style.right = '-2px';
  cornerBadge.style.width = '17px';
  cornerBadge.style.height = '17px';
  cornerBadge.style.borderRadius = '9999px';
  cornerBadge.style.backgroundColor = isSelected ? Palette.obsidian : Palette.accentWarm;
  cornerBadge.style.border = '1.5px solid #FFFFFF';
  cornerBadge.style.boxShadow = '0 2px 5px rgba(17, 17, 19, 0.24)';
  cornerBadge.style.display = 'flex';
  cornerBadge.style.alignItems = 'center';
  cornerBadge.style.justifyContent = 'center';
  cornerBadge.innerHTML =
    '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';

  avatarWrap.appendChild(circle);
  avatarWrap.appendChild(cornerBadge);

  // Floating 3-line editorial label to the right of the circular icon
  const labelCol = document.createElement('div');
  labelCol.style.display = 'flex';
  labelCol.style.flexDirection = 'column';
  labelCol.style.gap = '1px';
  labelCol.style.maxWidth = '156px';
  labelCol.style.textShadow =
    '-1px -1px 0 rgba(255,255,255,0.95), 1px -1px 0 rgba(255,255,255,0.95), -1px 1px 0 rgba(255,255,255,0.95), 1px 1px 0 rgba(255,255,255,0.95), 0 1px 5px rgba(255,255,255,0.95)';

  if (marker.eyebrow) {
    const eyebrow = document.createElement('span');
    eyebrow.textContent = marker.eyebrow;
    eyebrow.style.fontSize = '10.5px';
    eyebrow.style.fontStyle = 'italic';
    eyebrow.style.fontWeight = '500';
    eyebrow.style.color = '#3F3F46';
    eyebrow.style.whiteSpace = 'nowrap';
    eyebrow.style.overflow = 'hidden';
    eyebrow.style.textOverflow = 'ellipsis';
    labelCol.appendChild(eyebrow);
  }

  if (marker.title) {
    const title = document.createElement('span');
    title.textContent = marker.title;
    title.style.fontSize = isSelected ? '13px' : '12px';
    title.style.fontWeight = '700';
    title.style.letterSpacing = '-0.15px';
    title.style.color = Palette.obsidian;
    title.style.lineHeight = '1.15';
    title.style.whiteSpace = 'nowrap';
    title.style.overflow = 'hidden';
    title.style.textOverflow = 'ellipsis';
    labelCol.appendChild(title);
  }

  if (marker.caption) {
    const caption = document.createElement('span');
    caption.textContent = marker.caption;
    caption.style.fontSize = '10px';
    caption.style.fontStyle = 'italic';
    caption.style.fontWeight = '500';
    caption.style.color = '#52525B';
    caption.style.whiteSpace = 'nowrap';
    caption.style.overflow = 'hidden';
    caption.style.textOverflow = 'ellipsis';
    labelCol.appendChild(caption);
  }

  inner.appendChild(avatarWrap);
  inner.appendChild(labelCol);
  host.appendChild(inner);
  return host;
}

/**
 * Spatial floating pill marker (Airbnb / Editorial Atlas style — not a Google teardrop pin).
 * Active venue becomes an elevated obsidian spotlight pill displaying rank + name + rating.
 */
function createSpatialMarkerElement(
  marker: MapMarkerItem,
  isSelected: boolean
): HTMLDivElement {
  ensureCustomStylesheet();

  const isEvent = marker.variant === 'event';
  const isSpotlight = isSelected || isEvent;
  const spotlightBg = isEvent ? Palette.accentWarm : Palette.obsidian;

  const host = document.createElement('div');
  host.className = 'map-marker-host';
  host.style.cursor = 'pointer';
  host.style.zIndex = isEvent ? '35' : isSelected ? '30' : '5';
  if (marker.title) {
    host.title = marker.title;
  }

  const container = document.createElement('div');
  container.className = 'map-marker-inner';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.alignItems = 'center';
  container.style.transformOrigin = 'center bottom';
  container.style.transition = 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)';

  const pill = document.createElement('div');
  pill.style.display = 'flex';
  pill.style.alignItems = 'center';
  pill.style.gap = '6px';
  pill.style.padding = isSpotlight ? '7px 12px' : '5px 10px';
  pill.style.borderRadius = '9999px';
  pill.style.fontFamily =
    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  pill.style.whiteSpace = 'nowrap';
  pill.style.backgroundColor = isSpotlight
    ? isEvent
      ? 'rgba(200, 125, 40, 0.80)'
      : 'rgba(17, 17, 19, 0.72)'
    : 'rgba(255, 255, 255, 0.48)';
  pill.style.backgroundImage = isSpotlight
    ? 'linear-gradient(145deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.02) 55%, rgba(255,255,255,0.10) 100%)'
    : 'linear-gradient(145deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.34) 55%, rgba(255,255,255,0.58) 100%)';
  pill.style.backdropFilter = 'blur(24px) saturate(200%)';
  pill.style.color = isSpotlight ? '#FFFFFF' : Palette.textPrimary;
  pill.style.border = isSpotlight
    ? '1px solid rgba(255, 255, 255, 0.36)'
    : '1px solid rgba(255, 255, 255, 0.84)';
  pill.style.boxShadow = isSpotlight
    ? '0 12px 28px rgba(17, 17, 19, 0.32), inset 1px 1px 0 rgba(255, 255, 255, 0.32), inset -1px -1px 0 rgba(255, 255, 255, 0.10)'
    : '0 6px 20px rgba(17, 17, 19, 0.14), 0 0 0 0.5px rgba(17, 17, 19, 0.08), inset 1px 1px 0 rgba(255, 255, 255, 0.95), inset -1px -1px 0 rgba(255, 255, 255, 0.42)';

  if (marker.label) {
    const rank = document.createElement('span');
    rank.textContent = marker.label;
    rank.style.fontSize = '10.5px';
    rank.style.fontWeight = '700';
    rank.style.letterSpacing = '0.35px';
    rank.style.padding = '1px 6px';
    rank.style.borderRadius = '9999px';
    rank.style.backgroundColor = isSpotlight
      ? 'rgba(255, 255, 255, 0.2)'
      : Palette.surfaceMuted;
    rank.style.color = isSpotlight ? '#FFFFFF' : Palette.textPrimary;
    pill.appendChild(rank);
  }

  if (isSpotlight && marker.title) {
    const nameEl = document.createElement('span');
    nameEl.textContent =
      marker.title.length > 24 ? `${marker.title.slice(0, 23)}…` : marker.title;
    nameEl.style.fontSize = '12.5px';
    nameEl.style.fontWeight = '600';
    nameEl.style.letterSpacing = '-0.1px';
    pill.appendChild(nameEl);
  }

  if (typeof marker.rating === 'number') {
    const ratingEl = document.createElement('span');
    ratingEl.style.display = 'inline-flex';
    ratingEl.style.alignItems = 'center';
    ratingEl.style.gap = '2px';
    ratingEl.style.fontSize = '11.5px';
    ratingEl.style.fontWeight = '600';
    ratingEl.style.color = isSpotlight ? '#F5C469' : Palette.textSecondary;
    ratingEl.textContent = `★ ${marker.rating.toFixed(1)}`;
    pill.appendChild(ratingEl);
  } else if (!marker.label && !isSpotlight) {
    const dot = document.createElement('span');
    dot.style.width = '8px';
    dot.style.height = '8px';
    dot.style.borderRadius = '9999px';
    dot.style.backgroundColor = Palette.obsidian;
    pill.appendChild(dot);
  }

  // Minimal anchor stem + dot beneath pill
  const stemWrapper = document.createElement('div');
  stemWrapper.style.position = 'relative';
  stemWrapper.style.display = 'flex';
  stemWrapper.style.flexDirection = 'column';
  stemWrapper.style.alignItems = 'center';

  const stem = document.createElement('div');
  stem.style.width = '1.5px';
  stem.style.height = isSpotlight ? '9px' : '6px';
  stem.style.backgroundColor = isSpotlight ? spotlightBg : 'rgba(17, 17, 19, 0.35)';

  const anchorDot = document.createElement('div');
  anchorDot.style.width = isSpotlight ? '9px' : '6px';
  anchorDot.style.height = isSpotlight ? '9px' : '6px';
  anchorDot.style.borderRadius = '9999px';
  anchorDot.style.backgroundColor = isSpotlight ? spotlightBg : Palette.textPrimary;
  anchorDot.style.border = '2px solid #FFFFFF';
  anchorDot.style.boxShadow = '0 1px 4px rgba(17, 17, 19, 0.25)';

  if (isSpotlight) {
    const pulse = document.createElement('div');
    pulse.style.position = 'absolute';
    pulse.style.bottom = '-5px';
    pulse.style.width = '20px';
    pulse.style.height = '20px';
    pulse.style.borderRadius = '9999px';
    pulse.style.backgroundColor = isEvent
      ? 'rgba(200, 125, 40, 0.36)'
      : 'rgba(17, 17, 19, 0.28)';
    pulse.style.animation = 'mapExplorerSpotPulse 2s ease-out infinite';
    stemWrapper.appendChild(pulse);
  }

  stemWrapper.appendChild(stem);
  stemWrapper.appendChild(anchorDot);

  container.appendChild(pill);
  container.appendChild(stemWrapper);
  host.appendChild(container);
  return host;
}

function createUserLocationElement(): HTMLDivElement {
  ensureCustomStylesheet();

  const wrapper = document.createElement('div');
  // Do NOT set position: relative here — MapLibre's .maplibregl-marker requires position: absolute; top: 0; left: 0.
  wrapper.style.zIndex = '25';
  wrapper.style.display = 'flex';
  wrapper.style.flexDirection = 'column';
  wrapper.style.alignItems = 'center';
  wrapper.style.pointerEvents = 'none';

  const badge = document.createElement('div');
  badge.textContent = 'You';
  badge.style.position = 'absolute';
  badge.style.bottom = '26px';
  badge.style.whiteSpace = 'nowrap';
  badge.style.backgroundColor = Palette.obsidian;
  badge.style.color = '#FFFFFF';
  badge.style.fontFamily =
    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  badge.style.fontSize = '10.5px';
  badge.style.fontWeight = '600';
  badge.style.letterSpacing = '0.4px';
  badge.style.textTransform = 'uppercase';
  badge.style.padding = '3px 8px';
  badge.style.borderRadius = '9999px';
  badge.style.boxShadow = '0 4px 12px rgba(17, 17, 19, 0.24)';

  const beacon = document.createElement('div');
  beacon.style.position = 'relative';
  beacon.style.width = '22px';
  beacon.style.height = '22px';
  beacon.style.display = 'flex';
  beacon.style.alignItems = 'center';
  beacon.style.justifyContent = 'center';

  const pulseRing = document.createElement('div');
  pulseRing.style.position = 'absolute';
  pulseRing.style.width = '22px';
  pulseRing.style.height = '22px';
  pulseRing.style.borderRadius = '9999px';
  pulseRing.style.backgroundColor = 'rgba(37, 99, 235, 0.42)';
  pulseRing.style.animation = 'mapExplorerPulse 2.2s ease-out infinite';

  const coreDot = document.createElement('div');
  coreDot.style.position = 'relative';
  coreDot.style.width = '12px';
  coreDot.style.height = '12px';
  coreDot.style.borderRadius = '9999px';
  coreDot.style.backgroundColor = Palette.accent;
  coreDot.style.border = '2.5px solid #ffffff';
  coreDot.style.boxShadow = '0 2px 6px rgba(17, 17, 19, 0.3)';

  beacon.appendChild(pulseRing);
  beacon.appendChild(coreDot);
  wrapper.appendChild(badge);
  wrapper.appendChild(beacon);
  return wrapper;
}

export const MapCanvas = forwardRef<MapCanvasHandle, MapCanvasProps>(function MapCanvas(
  {
    styleUrl,
    initialCenter,
    initialZoom,
    markers,
    selectedMarkerId,
    userLocation,
    showUserLocation = false,
    onViewportChange,
    onMapPress,
    onMapLongPress,
    onMarkerPress,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<MapLibreMap | null>(null);
  const markerInstancesRef = useRef<MapLibreMarker[]>([]);
  const userMarkerRef = useRef<MapLibreMarker | null>(null);
  const activeStyleUrlRef = useRef<string>(styleUrl);

  const callbacksRef = useRef({
    onViewportChange,
    onMapPress,
    onMapLongPress,
    onMarkerPress,
  });
  callbacksRef.current = {
    onViewportChange,
    onMapPress,
    onMapLongPress,
    onMarkerPress,
  };

  useImperativeHandle(
    ref,
    () => ({
      flyTo: (target: MapCameraTarget) => {
        const map = mapInstanceRef.current;
        if (!map) return;

        // Convert desired edge clearance into an exact pixel offset from viewport center,
        // and reset persistent map padding so stale fitBounds padding never shifts the pin.
        const pad = target.padding ?? { top: 0, right: 0, bottom: 0, left: 0 };
        const offsetX = Math.round((pad.left - pad.right) / 2);
        const offsetY = Math.round((pad.top - pad.bottom) / 2);

        map.flyTo({
          center: [target.center.longitude, target.center.latitude],
          zoom: target.zoom ?? map.getZoom(),
          bearing: target.bearing ?? 0,
          pitch: target.pitch ?? 0,
          padding: { top: 0, right: 0, bottom: 0, left: 0 },
          offset: [offsetX, offsetY],
          duration: target.durationMs ?? 750,
        });
      },
      fitBounds: (bounds: BoundingBox, padding: number | FitBoundsPadding = 64) => {
        const resolved =
          typeof padding === 'number'
            ? {
                top: padding + 72,
                right: padding,
                bottom: padding + 140,
                left: padding,
              }
            : padding;
        mapInstanceRef.current?.fitBounds(
          [
            [bounds[0], bounds[1]],
            [bounds[2], bounds[3]],
          ],
          {
            padding: resolved,
            maxZoom: 13.2,
            duration: 750,
          }
        );
      },
      zoomBy: (delta: number) => {
        const map = mapInstanceRef.current;
        if (!map) return;
        const nextZoom = Math.min(20, Math.max(1, map.getZoom() + delta));
        map.easeTo({ zoom: nextZoom, duration: 220 });
      },
      resetNorth: () => {
        mapInstanceRef.current?.easeTo({ bearing: 0, pitch: 0, duration: 350 });
      },
    }),
    []
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (typeof window !== 'undefined') {
      setWorkerUrl(new URL('/maplibre-gl-worker.js', window.location.origin).href);
    }

    const map = new MapLibreMap({
      container,
      style: styleUrl,
      center: [initialCenter.longitude, initialCenter.latitude],
      zoom: initialZoom,
      attributionControl: { compact: true },
    });

    activeStyleUrlRef.current = styleUrl;
    mapInstanceRef.current = map;

    map.on('moveend', () => {
      const center = map.getCenter();
      callbacksRef.current.onViewportChange?.({
        center: { latitude: center.lat, longitude: center.lng },
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      });
    });

    map.on('click', (event: MapMouseEvent) => {
      if (event.originalEvent.button !== 0) return;
      callbacksRef.current.onMapPress?.({
        latitude: event.lngLat.lat,
        longitude: event.lngLat.lng,
      });
    });

    const handleWindowResize = () => {
      map.resize();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleWindowResize);
      window.addEventListener('orientationchange', handleWindowResize);
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.resize();
          })
        : null;
    resizeObserver?.observe(container);

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleWindowResize);
        window.removeEventListener('orientationchange', handleWindowResize);
      }
      resizeObserver?.disconnect();
      markerInstancesRef.current.forEach((m) => m.remove());
      markerInstancesRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      map.remove();
      mapInstanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || activeStyleUrlRef.current === styleUrl) return;
    activeStyleUrlRef.current = styleUrl;
    map.setStyle(styleUrl);
  }, [styleUrl]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markerInstancesRef.current.forEach((instance) => instance.remove());

    // Render unselected markers first so the active spotlight pill always sits on top
    const ordered = [...markers].sort((a, b) => {
      const aSel = a.id === selectedMarkerId ? 1 : 0;
      const bSel = b.id === selectedMarkerId ? 1 : 0;
      return aSel - bSel;
    });

    markerInstancesRef.current = ordered.map((marker) => {
      const isEventPin = marker.variant === 'event';
      const isSelected = marker.id === selectedMarkerId || marker.variant === 'selected';
      const element = isEventPin
        ? createEventIconMarkerElement(marker, isSelected)
        : createSpatialMarkerElement(marker, isSelected);

      element.addEventListener('click', (event) => {
        event.stopPropagation();
        callbacksRef.current.onMarkerPress?.(marker.id);
      });

      // For circular event pins, anchor left with -size/2 offset so the circle center sits exactly on lngLat
      if (isEventPin) {
        const radius = isSelected ? 24 : 21;
        return new MapLibreMarker({ element, anchor: 'left', offset: [-radius, 0] })
          .setLngLat([marker.coordinates.longitude, marker.coordinates.latitude])
          .addTo(map);
      }

      return new MapLibreMarker({
        element,
        anchor: 'bottom',
        offset: [0, isSelected ? 5 : 3],
      })
        .setLngLat([marker.coordinates.longitude, marker.coordinates.latitude])
        .addTo(map);
    });
  }, [markers, selectedMarkerId]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (showUserLocation && userLocation) {
      userMarkerRef.current = new MapLibreMarker({
        element: createUserLocationElement(),
        anchor: 'center',
      })
        .setLngLat([userLocation.longitude, userLocation.latitude])
        .addTo(map);
    }
  }, [showUserLocation, userLocation]);

  return (
    <View style={styles.container}>
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          overflow: 'hidden',
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
});
