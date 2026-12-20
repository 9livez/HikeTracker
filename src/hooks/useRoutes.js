import { useState, useEffect, useRef, useCallback } from 'react';
import { ensureColorIndex } from '../utils/colors';

const STORAGE_KEY = 'hiking_routes';
const SAVE_DEBOUNCE_MS = 300;
const STORAGE_ERROR_MSG = 'Storage limit reached. Please export a JSON backup.';

function generateUniqueRouteId(existingIds) {
  let candidate;
  do {
    candidate = `route-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  } while (existingIds.has(candidate));
  return candidate;
}

export function useRoutes({ onError } = {}) {
  const [routes, setRoutes] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(r => ({
        ...r,
        style: ensureColorIndex(r.style),
      }));
    } catch {
      return [];
    }
  });

  const routesRef = useRef(routes);
  const onErrorRef = useRef(onError);
  const saveTimerRef = useRef(null);
  const hasPendingSaveRef = useRef(false);
  const isInitialMountRef = useRef(true);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const writeRoutesToStorage = useCallback((routesToSave) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(routesToSave));
      hasPendingSaveRef.current = false;
    } catch {
      onErrorRef.current?.(STORAGE_ERROR_MSG);
    }
  }, []);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (hasPendingSaveRef.current) {
      writeRoutesToStorage(routesRef.current);
    }
  }, [writeRoutesToStorage]);

  useEffect(() => {
    routesRef.current = routes;
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    hasPendingSaveRef.current = true;
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      writeRoutesToStorage(routesRef.current);
    }, SAVE_DEBOUNCE_MS);

    return () => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [routes, writeRoutesToStorage]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      flushPendingSave();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingSave();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  const updateRouteStyle = useCallback((routeId, styleObj) => {
    setRoutes(prev =>
      prev.map(r =>
        r.id === routeId
          ? { ...r, style: { ...(r.style || {}), ...styleObj } }
          : r
      )
    );
  }, []);

  const updateRouteData = useCallback((routeId, dataObj) => {
    setRoutes(prev =>
      prev.map(r => (r.id === routeId ? { ...r, ...dataObj } : r))
    );
  }, []);

  const importRoutes = useCallback((parsedData, mode = 'overwrite') => {
    const isValid =
      Array.isArray(parsedData) &&
      parsedData.every(
        r =>
          r &&
          typeof r === 'object' &&
          Array.isArray(r.anchors) &&
          Array.isArray(r.paths)
      );

    if (!isValid) {
      return { ok: false, error: 'Invalid backup format.' };
    }

    const sanitized = parsedData.map(r => ({
      ...r,
      style: ensureColorIndex(r.style),
    }));

    if (mode === 'overwrite') {
      const seenIds = new Set();
      const deduplicated = sanitized.map(r => {
        const id =
          r.id && !seenIds.has(r.id) ? r.id : generateUniqueRouteId(seenIds);
        seenIds.add(id);
        return id === r.id ? r : { ...r, id };
      });
      setRoutes(deduplicated);
    } else {
      setRoutes(prev => {
        const existingIds = new Set(prev.map(r => r.id));
        const mergedIncoming = sanitized.map(r => {
          const id =
            r.id && !existingIds.has(r.id)
              ? r.id
              : generateUniqueRouteId(existingIds);
          existingIds.add(id);
          return id === r.id ? r : { ...r, id };
        });
        return [...prev, ...mergedIncoming];
      });
    }

    return { ok: true, count: sanitized.length };
  }, []);

  const clearRoutes = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    hasPendingSaveRef.current = false;
    routesRef.current = [];
    setRoutes([]);
    try {
      localStorage.setItem(STORAGE_KEY, '[]');
    } catch {
      onErrorRef.current?.(STORAGE_ERROR_MSG);
    }
  }, []);

  return {
    routes,
    setRoutes,
    updateRouteStyle,
    updateRouteData,
    importRoutes,
    clearRoutes,
  };
}
