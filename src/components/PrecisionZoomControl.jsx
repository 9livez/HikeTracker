import React, { useState, useEffect } from 'react';
import { useMap } from '@vis.gl/react-google-maps';

const DEFAULT_ZOOM = 13;

export const PrecisionZoomControl = React.memo(function PrecisionZoomControl() {
  const map = useMap();
  const [currentZoom, setCurrentZoom] = useState(() => map?.getZoom() ?? DEFAULT_ZOOM);

  useEffect(() => {
    if (!map) return;

    const listener = map.addListener('zoom_changed', () => {
      const zoom = map.getZoom();
      if (typeof zoom === 'number') {
        setCurrentZoom(zoom);
      }
    });

    return () => {
      window.google.maps.event.removeListener(listener);
    };
  }, [map]);

  const handleZoomChange = (e) => {
    const newZoom = parseFloat(e.target.value);
    setCurrentZoom(newZoom);
    if (map) {
      map.setZoom(newZoom);
    }
  };

  return (
    <div className="precision-zoom-control">
      <label>Zoom: {currentZoom.toFixed(2)}x</label>
      <input
        type="range"
        min="3"
        max="20"
        step="0.05"
        value={currentZoom}
        onChange={handleZoomChange}
        className="precision-zoom-slider"
        title="Fine-tune map zoom level"
      />
    </div>
  );
});
