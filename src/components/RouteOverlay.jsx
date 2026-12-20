import React, { useMemo, useCallback } from 'react';
import { Marker } from '@vis.gl/react-google-maps';
import { Polyline } from '../utils/googleMapsComponents';
import { resolveColor } from '../utils/colors';

export const RouteOverlay = React.memo(function RouteOverlay({
  route,
  isActive,
  isGlobalView,
  activeTool,
  globalStyle,
  mapCursor,
  onPolylineClick,
  onAnchorClick,
  onAnchorDragStart,
  onAnchorDragEnd,
}) {
  const flatPath = useMemo(() => {
    if (!route.paths || route.paths.length === 0) return [];
    const result = [];
    for (let i = 0; i < route.paths.length; i++) {
      const segment = route.paths[i];
      if (!segment || segment.length === 0) continue;
      for (let j = 0; j < segment.length; j++) {
        const pt = segment[j];
        const prev = result[result.length - 1];
        if (prev && prev.lat === pt.lat && prev.lng === pt.lng) {
          continue;
        }
        result.push(pt);
      }
    }
    return result;
  }, [route.paths]);

  const routeColor = isGlobalView ? resolveColor(globalStyle) : resolveColor(route.style);
  const routeWeight = isGlobalView ? globalStyle.weight : (route.style?.weight || 4);
  const globalOpacity = (globalStyle?.opacity ?? 90) / 100;

  const polylineOptions = useMemo(
    () => ({
      strokeColor: routeColor,
      strokeWeight: isGlobalView ? routeWeight : (isActive ? routeWeight + 2 : routeWeight),
      strokeOpacity: isGlobalView ? globalOpacity : (isActive ? 1.0 : 0.6),
      clickable: !isGlobalView,
      zIndex: isGlobalView ? 2 : (isActive ? 10 : 1),
    }),
    [routeColor, routeWeight, globalOpacity, isGlobalView, isActive]
  );

  const markerIcon = useMemo(
    () => ({
      path: 0, // google.maps.SymbolPath.CIRCLE
      fillColor: routeColor,
      fillOpacity: 1,
      strokeColor: 'white',
      strokeWeight: 2,
      scale: 6,
    }),
    [routeColor]
  );

  const handlePolylineClick = useCallback(
    (e) => {
      onPolylineClick(route.id, e);
    },
    [onPolylineClick, route.id]
  );

  const showAnchors = !isGlobalView && (activeTool === 'draw' || activeTool === 'erase');
  const isDraggable = isActive && activeTool === 'draw';
  const markerCursor = isDraggable ? 'grab' : mapCursor;

  return (
    <>
      {flatPath.length > 0 && (
        <Polyline
          path={flatPath}
          options={polylineOptions}
          onClick={handlePolylineClick}
        />
      )}

      {showAnchors &&
        route.anchors.map((anchor, i) => (
          <Marker
            key={`${route.id}-anchor-${i}`}
            position={anchor}
            draggable={isDraggable}
            onDragStart={onAnchorDragStart}
            onDragEnd={(e) => onAnchorDragEnd(route.id, i, e)}
            onClick={() => onAnchorClick(route.id, i)}
            title={`Point ${i}`}
            zIndex={isActive ? 20 : 5}
            cursor={markerCursor}
            icon={markerIcon}
          />
        ))}
    </>
  );
});
