import { useMap } from '@vis.gl/react-google-maps';
import { useEffect, useRef } from 'react';

// Custom Polyline component because vis.gl/react-google-maps doesn't include one natively
export const Polyline = ({ path, options, onClick }) => {
  const map = useMap();
  const polylineRef = useRef(null);
  const onClickRef = useRef(onClick);
  const pathRef = useRef(path);
  const optionsRef = useRef(options);

  useEffect(() => {
    onClickRef.current = onClick;
  }, [onClick]);

  useEffect(() => {
    pathRef.current = path;
    polylineRef.current?.setPath(path);
  }, [path]);

  useEffect(() => {
    optionsRef.current = options;
    if (options) {
      polylineRef.current?.setOptions(options);
    }
  }, [options]);

  useEffect(() => {
    if (!map) return;

    const polyline = new window.google.maps.Polyline({
      path: pathRef.current,
      ...optionsRef.current,
    });
    polyline.setMap(map);
    polylineRef.current = polyline;

    const listener = window.google.maps.event.addListener(polyline, 'click', (e) => {
      onClickRef.current?.(e);
    });

    return () => {
      window.google.maps.event.removeListener(listener);
      polyline.setMap(null);
      polylineRef.current = null;
    };
  }, [map]);

  return null;
};
