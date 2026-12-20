import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { MapContainer } from './components/MapContainer';
import { Toolbar } from './components/Toolbar';
import { MapStylePicker } from './components/MapStylePicker';
import { RouteStyling } from './components/RouteStyling';
import { RouteInfoPanel } from './components/RouteInfoPanel';
import { Map as MapIcon, Download, Upload, Eye, Trash2, FileJson, MapPin, Ruler } from 'lucide-react';
import { downloadKML } from './utils/kmlExport';
import { downloadJSON } from './utils/fileExport';
import { calculateRouteLength, formatDistance } from './utils/distance';
import { PRESET_COLORS } from './utils/colors';
import { useRoutes } from './hooks/useRoutes';
import './index.css';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const isValidRouteBackup = (parsed) =>
  Array.isArray(parsed) &&
  parsed.every(
    (r) =>
      r &&
      typeof r === 'object' &&
      Array.isArray(r.anchors) &&
      Array.isArray(r.paths)
  );

function App() {
  const [activeTool, setActiveTool] = useState('draw'); // 'draw', 'erase'
  const [routeSelection, setRouteSelection] = useState({ id: null, infoDismissed: false });
  const [mapStyleKey, setMapStyleKey] = useState('light');
  const [toastMessage, setToastMessage] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [isGlobalView, setIsGlobalView] = useState(false);
  const [globalStyle, setGlobalStyle] = useState({ colorIndex: 0, color: PRESET_COLORS[0], weight: 4, opacity: 90 });
  const [showClearModal, setShowClearModal] = useState(false);
  const [pendingImportRoutes, setPendingImportRoutes] = useState(null);
  const [openMenu, setOpenMenu] = useState(null); // null | 'export' | 'mapStyle' | 'routeStyle'
  const [resetTrigger, setResetTrigger] = useState(0);

  const fileInputRef = useRef(null);
  const exportMenuRef = useRef(null);
  const rightPanelRef = useRef(null);

  const displayToast = useCallback((msg) => {
    setToastMessage(msg);
    setShowToast(true);
  }, []);

  const {
    routes,
    setRoutes,
    updateRouteStyle: updateRouteStyleById,
    updateRouteData: updateRouteDataById,
    importRoutes,
    clearRoutes,
  } = useRoutes({ onError: displayToast });

  useEffect(() => {
    if (showToast) {
      const t = setTimeout(() => setShowToast(false), 2500);
      return () => clearTimeout(t);
    }
  }, [showToast, toastMessage]);

  const hasOpenOverlay = Boolean(openMenu || showClearModal || pendingImportRoutes);

  useEffect(() => {
    if (!hasOpenOverlay) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (pendingImportRoutes) {
          setPendingImportRoutes(null);
        } else if (showClearModal) {
          setShowClearModal(false);
        } else if (openMenu) {
          setOpenMenu(null);
        }
      }
    };

    const handleMouseDown = (e) => {
      if (!openMenu) return;
      const container = openMenu === 'export' ? exportMenuRef.current : rightPanelRef.current;
      if (container && !container.contains(e.target)) {
        setOpenMenu(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [hasOpenOverlay, openMenu, showClearModal, pendingImportRoutes]);

  const activeRouteId = routeSelection.id;
  const showInfoPanel = Boolean(activeRouteId && !routeSelection.infoDismissed);

  const handleSetActiveRouteId = useCallback((nextId) => {
    setRouteSelection((prev) => {
      const resolvedId = typeof nextId === 'function' ? nextId(prev.id) : nextId;
      return prev.id === resolvedId ? prev : { id: resolvedId, infoDismissed: false };
    });
  }, []);

  const activeRoute = useMemo(
    () => routes.find((r) => r.id === activeRouteId),
    [routes, activeRouteId]
  );

  const displayDistance = useMemo(() => {
    if (isGlobalView) {
      const totalMeters = routes.reduce((acc, r) => acc + calculateRouteLength(r), 0);
      return formatDistance(totalMeters);
    }
    if (activeRoute) {
      const routeMeters = calculateRouteLength(activeRoute);
      return formatDistance(routeMeters);
    }
    return null;
  }, [isGlobalView, routes, activeRoute]);

  const handleUpdateGlobalStyle = useCallback((patch) => {
    setGlobalStyle((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateRouteStyle = useCallback(
    (styleObj) => {
      if (isGlobalView) {
        handleUpdateGlobalStyle(styleObj);
      } else if (activeRouteId) {
        updateRouteStyleById(activeRouteId, styleObj);
      }
    },
    [isGlobalView, activeRouteId, handleUpdateGlobalStyle, updateRouteStyleById]
  );

  const handleUpdateRouteData = useCallback(
    (dataObj) => {
      if (activeRouteId) {
        updateRouteDataById(activeRouteId, dataObj);
      }
    },
    [activeRouteId, updateRouteDataById]
  );

  const handleExport = useCallback(() => {
    downloadJSON(routes);
    setOpenMenu(null);
    displayToast("Backup exported successfully!");
  }, [routes, displayToast]);

  const handleExportKML = useCallback(() => {
    downloadKML(routes);
    setOpenMenu(null);
    displayToast("KML exported for Google Maps!");
  }, [routes, displayToast]);

  const applyImport = useCallback(
    (parsedRoutes, mode) => {
      const result = importRoutes(parsedRoutes, mode);
      if (result?.ok) {
        displayToast("Backup restored seamlessly!");
        handleSetActiveRouteId(null);
      } else {
        displayToast(result?.error || "Invalid backup format.");
      }
      setPendingImportRoutes(null);
    },
    [importRoutes, displayToast, handleSetActiveRouteId]
  );

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const inputEl = e.target;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (isValidRouteBackup(parsed)) {
          if (routes.length === 0) {
            applyImport(parsed, 'overwrite');
          } else {
            setOpenMenu(null);
            setPendingImportRoutes(parsed);
          }
        } else {
          displayToast("Invalid backup format.");
        }
      } catch {
        displayToast("Failed to parse backup.");
      }
      inputEl.value = '';
    };
    reader.readAsText(file);
  };

  const executeClear = useCallback(() => {
    clearRoutes();
    handleSetActiveRouteId(null);
    setMapStyleKey('light');
    setActiveTool('draw');
    setIsGlobalView(false);
    setOpenMenu(null);
    setResetTrigger((prev) => prev + 1);
    setShowClearModal(false);
    displayToast("Map cleared and reset");
  }, [clearRoutes, handleSetActiveRouteId, displayToast]);

  const toggleMenu = useCallback((menuName) => {
    setOpenMenu((prev) => (prev === menuName ? null : menuName));
  }, []);

  const closeMenus = useCallback(() => {
    setOpenMenu(null);
  }, []);

  if (!API_KEY || API_KEY === 'your_api_key_here') {
    return (
      <div className="loading-overlay" style={{ flexDirection: 'column', gap: '16px' }}>
        <MapIcon size={48} color="var(--primary)" />
        <div style={{ textAlign: 'center', padding: '0 24px' }}>
          <h2>API Key Required</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px', maxWidth: '400px' }}>
            Please set your <code>VITE_GOOGLE_MAPS_API_KEY</code> in the <code>.env</code> file at the root of the project to continue.
          </p>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={API_KEY}>
      <div className="ui-layer">
        <header className="app-header" style={{ justifyContent: 'flex-start', gap: '24px' }}>
          <div className="brand">
            <MapIcon className="brand-icon" size={24} />
            <h1>HikeTracker</h1>
          </div>

          <div style={{ display: 'flex', gap: '8px', pointerEvents: 'auto' }}>
            <button
              type="button"
              className="tool-btn header-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Import Backup JSON"
            >
              <Upload size={16} />
              <span>Import</span>
            </button>
            <input type="file" accept=".json" style={{ display: 'none' }} ref={fileInputRef} onChange={handleImport} />

            <div className="dropdown-container" ref={exportMenuRef}>
              <button
                type="button"
                className={`tool-btn header-btn ${openMenu === 'export' ? 'active' : ''}`}
                onClick={() => toggleMenu('export')}
                title="Export Routes"
                aria-expanded={openMenu === 'export'}
              >
                <Download size={16} />
                <span>Export</span>
              </button>

              {openMenu === 'export' && (
                <div className="dropdown-menu">
                  <button type="button" className="dropdown-item" onClick={handleExport}>
                    <FileJson size={16} />
                    <span>Backup (JSON)</span>
                  </button>
                  <button type="button" className="dropdown-item" onClick={handleExportKML}>
                    <MapPin size={16} />
                    <span>Google Maps (KML)</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="tool-btn header-btn danger"
              onClick={() => {
                setOpenMenu(null);
                setShowClearModal(true);
              }}
              title="Clear Map"
            >
              <Trash2 size={16} />
              <span>Clear</span>
            </button>
          </div>
        </header>

        <div className={`toast ${showToast ? 'show' : ''}`}>
          {toastMessage}
        </div>

        {!isGlobalView && (
          <Toolbar
            activeTool={activeTool}
            setActiveTool={setActiveTool}
            activeRouteId={activeRouteId}
            setActiveRouteId={handleSetActiveRouteId}
          />
        )}

        <div className="right-floating-panel" ref={rightPanelRef}>
          <button
            type="button"
            className={`fab ${isGlobalView ? 'active' : ''}`}
            onClick={() => {
              setIsGlobalView((prev) => !prev);
              handleSetActiveRouteId(null);
              setOpenMenu(null);
            }}
            title="Global View Mode"
            aria-label="Global View Mode"
            aria-pressed={isGlobalView}
          >
            <Eye size={22} />
          </button>

          <MapStylePicker
            currentStyle={mapStyleKey}
            onChangeStyle={setMapStyleKey}
            isOpen={openMenu === 'mapStyle'}
            onToggle={() => toggleMenu('mapStyle')}
            onClose={closeMenus}
          />

          <RouteStyling
            activeRoute={isGlobalView ? { style: globalStyle } : activeRoute}
            updateRouteStyle={handleUpdateRouteStyle}
            title={isGlobalView ? "Global Appearance" : "Route Style"}
            isOpen={openMenu === 'routeStyle'}
            onToggle={() => toggleMenu('routeStyle')}
          />
        </div>

        {displayDistance && (
          <div className="distance-display">
            <Ruler className="distance-icon" size={18} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="distance-label">{isGlobalView ? "Total Distance" : "Route Distance"}</span>
              <span className="distance-value">{displayDistance}</span>
            </div>
          </div>
        )}

        {showClearModal && (
          <div
            className="modal-overlay"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowClearModal(false);
            }}
          >
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="clear-modal-title">
              <h2 id="clear-modal-title">Confirm Clear</h2>
              <p>Do you want to export your routes before clearing the map? This action cannot be undone.</p>
              <div className="modal-buttons">
                <button
                  type="button"
                  className="modal-btn primary"
                  onClick={() => {
                    handleExport();
                    executeClear();
                  }}
                >
                  Yes, Export &amp; Clear
                </button>
                <button type="button" className="modal-btn danger" onClick={executeClear}>
                  No, Just Clear
                </button>
                <button type="button" className="modal-btn secondary" onClick={() => setShowClearModal(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {pendingImportRoutes && (
          <div
            className="modal-overlay"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPendingImportRoutes(null);
            }}
          >
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="import-modal-title">
              <h2 id="import-modal-title">Import Routes</h2>
              <p>
                You have {routes.length} existing {routes.length === 1 ? 'route' : 'routes'} on the map.
                How would you like to import {pendingImportRoutes.length}{' '}
                {pendingImportRoutes.length === 1 ? 'route' : 'routes'} from this backup?
              </p>
              <div className="modal-buttons">
                <button
                  type="button"
                  className="modal-btn danger"
                  onClick={() => applyImport(pendingImportRoutes, 'overwrite')}
                >
                  Overwrite Existing
                </button>
                <button
                  type="button"
                  className="modal-btn primary"
                  onClick={() => applyImport(pendingImportRoutes, 'merge')}
                >
                  Combine with Existing
                </button>
                <button
                  type="button"
                  className="modal-btn secondary"
                  onClick={() => setPendingImportRoutes(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showInfoPanel && activeRoute && (
          <RouteInfoPanel
            route={activeRoute}
            distance={displayDistance}
            onUpdate={handleUpdateRouteData}
            onClose={() => setRouteSelection((prev) => ({ ...prev, infoDismissed: true }))}
          />
        )}
      </div>

      <MapContainer
        activeTool={activeTool}
        showToast={displayToast}
        activeRouteId={activeRouteId}
        setActiveRouteId={handleSetActiveRouteId}
        mapStyleKey={mapStyleKey}
        routes={routes}
        setRoutes={setRoutes}
        isGlobalView={isGlobalView}
        globalStyle={globalStyle}
        onUpdateGlobalStyle={handleUpdateGlobalStyle}
        resetTrigger={resetTrigger}
      />
    </APIProvider>
  );
}

export default App;
