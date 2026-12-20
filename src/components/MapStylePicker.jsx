import React, { useState } from 'react';
import { Layers } from 'lucide-react';

const MAP_STYLE_OPTIONS = [
  { key: 'normal', label: 'Normal' },
  { key: 'light', label: 'Light (Route Focus)' },
  { key: 'dark', label: 'Dark (Route Focus)' },
  { key: 'river', label: 'River & Transit' },
  { key: 'terrain', label: 'Terrain' },
  { key: 'satellite', label: 'Satellite' },
];

export const MapStylePicker = ({
  currentStyle,
  onChangeStyle,
  isOpen: controlledOpen,
  onToggle,
  onClose,
}) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;

  const handleToggle = () => {
    if (isControlled) {
      onToggle?.();
    } else {
      setUncontrolledOpen((prev) => !prev);
    }
  };

  const handleClose = () => {
    if (isControlled) {
      onClose?.();
    } else {
      setUncontrolledOpen(false);
    }
  };

  return (
    <div className="map-styles-container">
      <button
        type="button"
        className={`fab ${isOpen ? 'active' : ''}`}
        onClick={handleToggle}
        title="Map Layers"
        aria-label="Map Layers"
        aria-expanded={isOpen}
      >
        <Layers size={22} />
      </button>

      {isOpen && (
        <div className="styles-menu">
          <div className="styles-menu-title">Map Style</div>
          {MAP_STYLE_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              className={`style-item ${currentStyle === option.key ? 'active' : ''}`}
              onClick={() => {
                onChangeStyle(option.key);
                handleClose();
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
