import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import { Map as GoogleMap, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { mapStyles } from '../utils/mapStyles';
import { PRESET_COLORS } from '../utils/colors';
import { getDistance } from '../utils/distance';
import { PrecisionZoomControl } from './PrecisionZoomControl';
import { RouteOverlay } from './RouteOverlay';

const DEFAULT_CENTER = { lat: 35.6764, lng: 139.6500 };
const DEFAULT_ZOOM = 13;
const MAP_CONTAINER_STYLE = { width: '100vw', height: '100vh' };

const CURSORS = {
  draw: `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="%234F46E5" stroke-width="2"/><circle cx="8" cy="8" r="1.5" fill="%234F46E5"/></svg>') 8 8, crosshair`,
  erase: `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="8" fill="%23EF4444" fill-opacity="0.15" stroke="%23EF4444" stroke-width="2"/><line x1="5" y1="5" x2="13" y2="13" stroke="%23EF4444" stroke-width="2" stroke-linecap="round"/><line x1="13" y1="5" x2="5" y2="13" stroke="%23EF4444" stroke-width="2" stroke-linecap="round"/></svg>') 9 9, cell`,
  default: 'default',
};

export const MapContainer = ({
  activeTool,
  showToast,
  activeRouteId,
  setActiveRouteId,
  mapStyleKey,
  routes,
  setRoutes,
  isGlobalView,
  globalStyle,
  onUpdateGlobalStyle,
  resetTrigger,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const isDraggingMarker = useRef(false);
  const inFlightRoutesRef = useRef(new Set());
  const routeOpSeqRef = useRef(new Map());

  const routesRef = useRef(routes);
  const activeRouteIdRef = useRef(activeRouteId);
  const showToastRef = useRef(showToast);

  useEffect(() => {
    routesRef.current = routes;
  }, [routes]);

  useEffect(() => {
    activeRouteIdRef.current = activeRouteId;
  }, [activeRouteId]);

  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  useEffect(() => {
    if (resetTrigger > 0 && map) {
      routeOpSeqRef.current.clear();
      map.setZoom(DEFAULT_ZOOM);
      map.panTo(DEFAULT_CENTER);
    }
  }, [resetTrigger, map]);

  const directionsService = useMemo(() => {
    if (!routesLib) return null;
    return new routesLib.DirectionsService();
  }, [routesLib]);

  const nextRouteSeq = useCallback((routeId) => {
    const next = (routeOpSeqRef.current.get(routeId) ?? 0) + 1;
    routeOpSeqRef.current.set(routeId, next);
    return next;
  }, []);

  const getDirections = useCallback(
    async (origin, destination) => {
      if (!directionsService) return [origin, destination];
      try {
        const res = await directionsService.route({
          origin,
          destination,
          travelMode: window.google.maps.TravelMode.WALKING,
        });
        if (res.routes && res.routes.length > 0) {
          return res.routes[0].overview_path.map((p) => ({ lat: p.lat(), lng: p.lng() }));
        }
      } catch (err) {
        console.error('Directions error', err);
      }
      return [origin, destination]; // fallback to straight line
    },
    [directionsService]
  );

  const handleMapClick = useCallback(
    async (event) => {
      if (isGlobalView) return;
      if (isDraggingMarker.current) return;
      if (activeTool !== 'draw') return;
      if (!event?.detail?.latLng) return;

      const newAnchor = {
        lat: event.detail.latLng.lat,
        lng: event.detail.latLng.lng,
      };

      const currentActiveRouteId = activeRouteIdRef.current;
      if (!currentActiveRouteId) {
        // Create new route
        const newRoute = {
          id: 'route-' + Date.now(),
          style: { colorIndex: 0, color: PRESET_COLORS[0], weight: 4 },
          anchors: [newAnchor],
          paths: [],
        };
        activeRouteIdRef.current = newRoute.id;
        setRoutes((prev) => [...prev, newRoute]);
        setActiveRouteId(newRoute.id);
        showToastRef.current('Started new route');
        return;
      }

      // Extend active route
      const targetRoute = routesRef.current.find((r) => r.id === currentActiveRouteId);
      if (!targetRoute || targetRoute.anchors.length === 0) return;
      if (inFlightRoutesRef.current.has(currentActiveRouteId)) return;

      inFlightRoutesRef.current.add(currentActiveRouteId);
      const seq = nextRouteSeq(currentActiveRouteId);

      try {
        showToastRef.current('Calculating route...');
        const lastAnchor = targetRoute.anchors[targetRoute.anchors.length - 1];
        const path = await getDirections(lastAnchor, newAnchor);

        if (routeOpSeqRef.current.get(currentActiveRouteId) !== seq) return;

        setRoutes((prev) =>
          prev.map((r) =>
            r.id === currentActiveRouteId
              ? {
                  ...r,
                  anchors: [...r.anchors, newAnchor],
                  paths: [...r.paths, path],
                }
              : r
          )
        );
        showToastRef.current('Route extended');
      } finally {
        inFlightRoutesRef.current.delete(currentActiveRouteId);
      }
    },
    [isGlobalView, activeTool, getDirections, nextRouteSeq, setRoutes, setActiveRouteId]
  );

  const handleAnchorDragStart = useCallback(() => {
    isDraggingMarker.current = true;
  }, []);

  const handleDragEnd = useCallback(
    async (routeId, anchorIndex, event) => {
      let lockAcquired = false;
      try {
        if (isGlobalView || activeTool !== 'draw') return;
        if (!event?.latLng) return;

        const targetRoute = routesRef.current.find((r) => r.id === routeId);
        if (!targetRoute || anchorIndex < 0 || anchorIndex >= targetRoute.anchors.length) return;
        if (inFlightRoutesRef.current.has(routeId)) return;

        const newPos = { lat: event.latLng.lat(), lng: event.latLng.lng() };
        inFlightRoutesRef.current.add(routeId);
        lockAcquired = true;
        const seq = nextRouteSeq(routeId);

        showToastRef.current('Recalculating route...');
        const anchorsSnapshot = targetRoute.anchors;
        const hasPrev = anchorIndex > 0;
        const hasNext = anchorIndex < anchorsSnapshot.length - 1;

        const [prevPath, nextPath] = await Promise.all([
          hasPrev ? getDirections(anchorsSnapshot[anchorIndex - 1], newPos) : Promise.resolve(null),
          hasNext ? getDirections(newPos, anchorsSnapshot[anchorIndex + 1]) : Promise.resolve(null),
        ]);

        if (routeOpSeqRef.current.get(routeId) !== seq) return;

        setRoutes((prev) =>
          prev.map((r) => {
            if (r.id !== routeId) return r;
            if (anchorIndex >= r.anchors.length) return r;
            const updatedAnchors = [...r.anchors];
            updatedAnchors[anchorIndex] = newPos;
            const updatedPaths = [...r.paths];
            if (hasPrev && prevPath) updatedPaths[anchorIndex - 1] = prevPath;
            if (hasNext && nextPath) updatedPaths[anchorIndex] = nextPath;
            return { ...r, anchors: updatedAnchors, paths: updatedPaths };
          })
        );
        showToastRef.current('Route adjusted');
      } finally {
        if (lockAcquired) {
          inFlightRoutesRef.current.delete(routeId);
        }
        setTimeout(() => {
          isDraggingMarker.current = false;
        }, 200);
      }
    },
    [isGlobalView, activeTool, getDirections, nextRouteSeq, setRoutes]
  );

  const handleAnchorClick = useCallback(
    async (routeId, anchorIndex) => {
      if (isGlobalView) return;
      if (activeTool === 'draw') {
        if (routeId !== activeRouteIdRef.current) {
          setActiveRouteId(routeId);
        }
        return;
      }

      if (activeTool !== 'erase') return;

      const targetRoute = routesRef.current.find((r) => r.id === routeId);
      if (!targetRoute || anchorIndex < 0 || anchorIndex >= targetRoute.anchors.length) return;
      if (inFlightRoutesRef.current.has(routeId)) return;

      if (targetRoute.anchors.length <= 1) {
        nextRouteSeq(routeId);
        setRoutes((prev) => prev.filter((r) => r.id !== routeId));
        if (activeRouteIdRef.current === routeId) {
          setActiveRouteId(null);
        }
        showToastRef.current('Route deleted');
        return;
      }

      // Endpoint anchor removal does not require Directions API recalculation
      if (anchorIndex === 0 || anchorIndex === targetRoute.anchors.length - 1) {
        nextRouteSeq(routeId);
        const isFirst = anchorIndex === 0;
        setRoutes((prev) =>
          prev.map((r) => {
            if (r.id !== routeId) return r;
            if (anchorIndex >= r.anchors.length) return r;
            const updatedAnchors = [...r.anchors];
            const updatedPaths = [...r.paths];
            updatedAnchors.splice(anchorIndex, 1);
            if (isFirst) {
              updatedPaths.splice(0, 1);
            } else {
              updatedPaths.splice(updatedPaths.length - 1, 1);
            }
            return { ...r, anchors: updatedAnchors, paths: updatedPaths };
          })
        );
        showToastRef.current('Anchor removed, route updated');
        return;
      }

      inFlightRoutesRef.current.add(routeId);
      const seq = nextRouteSeq(routeId);

      try {
        showToastRef.current('Removing anchor and recalculating...');
        const newSegment = await getDirections(
          targetRoute.anchors[anchorIndex - 1],
          targetRoute.anchors[anchorIndex + 1]
        );

        if (routeOpSeqRef.current.get(routeId) !== seq) return;

        setRoutes((prev) =>
          prev.map((r) => {
            if (r.id !== routeId) return r;
            if (anchorIndex <= 0 || anchorIndex >= r.anchors.length - 1) return r;
            const updatedAnchors = [...r.anchors];
            const updatedPaths = [...r.paths];
            updatedAnchors.splice(anchorIndex, 1);
            updatedPaths.splice(anchorIndex - 1, 2, newSegment);
            return { ...r, anchors: updatedAnchors, paths: updatedPaths };
          })
        );
        showToastRef.current('Anchor removed, route updated');
      } finally {
        inFlightRoutesRef.current.delete(routeId);
      }
    },
    [isGlobalView, activeTool, getDirections, nextRouteSeq, setRoutes, setActiveRouteId]
  );

  const handlePolylineClick = useCallback(
    async (routeId, e) => {
      if (isGlobalView) return;
      if (isDraggingMarker.current) return;

      if (activeTool === 'erase') {
        setActiveRouteId(routeId);
        return;
      }

      if (activeTool === 'draw' && routeId !== activeRouteIdRef.current) {
        setActiveRouteId(routeId);
        return;
      }

      if (activeTool !== 'draw') return;

      // Active tool is draw and routeId is activeRouteId -> proceed with split
      const targetRoute = routesRef.current.find((r) => r.id === routeId);
      if (!targetRoute || targetRoute.paths.length === 0) return;
      if (inFlightRoutesRef.current.has(routeId)) return;

      if (!e || !e.latLng) return;
      const clickPos = { lat: e.latLng.lat(), lng: e.latLng.lng() };

      for (let i = 0; i < targetRoute.anchors.length; i++) {
        if (getDistance(clickPos, targetRoute.anchors[i]) < 20) {
          return;
        }
      }

      let closestSegmentIndex = -1;
      let minDistance = Infinity;
      for (let i = 0; i < targetRoute.paths.length; i++) {
        const segment = targetRoute.paths[i];
        for (let j = 0; j < segment.length; j++) {
          const d = getDistance(clickPos, segment[j]);
          if (d < minDistance) {
            minDistance = d;
            closestSegmentIndex = i;
          }
        }
      }

      if (closestSegmentIndex === -1 || minDistance === Infinity) return;

      const p1 = targetRoute.anchors[closestSegmentIndex];
      const p2 = clickPos;
      const p3 = targetRoute.anchors[closestSegmentIndex + 1];
      if (!p1 || !p3) return;

      inFlightRoutesRef.current.add(routeId);
      const seq = nextRouteSeq(routeId);

      try {
        showToastRef.current('Inserting anchor...');
        const [seg1, seg2] = await Promise.all([
          getDirections(p1, p2),
          getDirections(p2, p3),
        ]);

        if (routeOpSeqRef.current.get(routeId) !== seq) return;

        const newAnchorIndex = closestSegmentIndex + 1;
        setRoutes((prev) =>
          prev.map((r) => {
            if (r.id !== routeId) return r;
            if (closestSegmentIndex >= r.paths.length) return r;
            const updatedAnchors = [...r.anchors];
            const updatedPaths = [...r.paths];
            updatedAnchors.splice(newAnchorIndex, 0, clickPos);
            updatedPaths.splice(closestSegmentIndex, 1, seg1, seg2);
            return { ...r, anchors: updatedAnchors, paths: updatedPaths };
          })
        );
        showToastRef.current('Anchor inserted');
      } finally {
        inFlightRoutesRef.current.delete(routeId);
      }
    },
    [isGlobalView, activeTool, getDirections, nextRouteSeq, setRoutes, setActiveRouteId]
  );

  const mapCursor = isGlobalView ? CURSORS.default : (CURSORS[activeTool] || CURSORS.default);

  let currentStyles = undefined;
  let currentMapTypeId = 'roadmap';

  if (mapStyleKey === 'light') currentStyles = mapStyles.light;
  if (mapStyleKey === 'dark') currentStyles = mapStyles.dark;
  if (mapStyleKey === 'river') currentStyles = mapStyles.river;
  if (mapStyleKey === 'terrain') currentMapTypeId = 'terrain';
  if (mapStyleKey === 'satellite') currentMapTypeId = 'hybrid';

  const globalOpacity = globalStyle?.opacity ?? 90;

  return (
    <div className="map-container">
      {isGlobalView && (
        <div className="global-view-controls">
          <PrecisionZoomControl />
          <div className="precision-zoom-control">
            <label htmlFor="global-opacity-slider">Opacity: {globalOpacity}%</label>
            <input
              id="global-opacity-slider"
              type="range"
              min="0"
              max="100"
              step="1"
              value={globalOpacity}
              onChange={(e) => onUpdateGlobalStyle({ opacity: parseInt(e.target.value, 10) })}
              className="precision-zoom-slider"
              title="Adjust global route opacity"
              aria-label="Route opacity"
            />
          </div>
        </div>
      )}

      <GoogleMap
        mapTypeId={currentMapTypeId}
        defaultZoom={DEFAULT_ZOOM}
        defaultCenter={DEFAULT_CENTER}
        disableDefaultUI={true}
        gestureHandling="greedy"
        onClick={handleMapClick}
        style={MAP_CONTAINER_STYLE}
        styles={currentStyles}
        draggableCursor={mapCursor}
        isFractionalZoomEnabled={true}
      >
        {routes.map((route) => (
          <RouteOverlay
            key={route.id}
            route={route}
            isActive={route.id === activeRouteId}
            isGlobalView={isGlobalView}
            activeTool={activeTool}
            globalStyle={globalStyle}
            mapCursor={mapCursor}
            onPolylineClick={handlePolylineClick}
            onAnchorClick={handleAnchorClick}
            onAnchorDragStart={handleAnchorDragStart}
            onAnchorDragEnd={handleDragEnd}
          />
        ))}
      </GoogleMap>
    </div>
  );
};
