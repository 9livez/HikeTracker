export const mapStyles = {
  light: [
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#a3ada9" }] },
    { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
    { featureType: "poi", elementType: "geometry", stylers: [{ color: "#e2e2e2" }] },
    { featureType: "transit", elementType: "geometry", stylers: [{ color: "#e2e2e2" }] },
    { featureType: "administrative", elementType: "labels.text.fill", stylers: [{ color: "#546e7a" }] },
    { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#757575" }] },
    { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] }
  ],
  dark: [
    { featureType: "all", elementType: "labels.text.fill", stylers: [{ color: "#8ec3b9" }, { visibility: "on" }] },
    { featureType: "all", elementType: "labels.text.stroke", stylers: [{ visibility: "on" }, { color: "#1a3646" }, { weight: 2 }, { lightness: -80 }] },
    { featureType: "all", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#4b9cb7" }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#c4def6" }] },
    { featureType: "administrative.neighborhood", elementType: "labels.text.fill", stylers: [{ color: "#c4def6" }] },
    { featureType: "landscape", elementType: "geometry.fill", stylers: [{ color: "#0f2636" }] },
    { featureType: "poi", elementType: "geometry.fill", stylers: [{ color: "#172f44" }] },
    { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#172f44" }] },
    { featureType: "road.highway", elementType: "geometry.fill", stylers: [{ color: "#264860" }] },
    { featureType: "road.arterial", elementType: "geometry.fill", stylers: [{ color: "#264860" }] },
    { featureType: "road.local", elementType: "geometry.fill", stylers: [{ color: "#264860" }] },
    { featureType: "transit", elementType: "geometry.fill", stylers: [{ color: "#264860" }] },
    { featureType: "water", elementType: "geometry.fill", stylers: [{ color: "#0a1924" }] }
  ],
  river: [
    // De-emphasized background (quiet canvas)
    { featureType: "landscape", elementType: "geometry", stylers: [{ color: "#f5f6f4" }] },
    { featureType: "landscape.man_made", elementType: "geometry", stylers: [{ color: "#eef0ed" }] },
    { featureType: "landscape.man_made", elementType: "labels", stylers: [{ visibility: "off" }] },
    { featureType: "poi", elementType: "all", stylers: [{ visibility: "off" }] },
    { featureType: "poi.park", elementType: "geometry.fill", stylers: [{ visibility: "on" }, { color: "#e6eee7" }] },
    { featureType: "poi.park", elementType: "labels", stylers: [{ visibility: "off" }] },
    { featureType: "road", elementType: "geometry.fill", stylers: [{ color: "#ffffff" }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#e6e8eb" }] },
    { featureType: "road.highway", elementType: "geometry.fill", stylers: [{ color: "#e9ecef" }] },
    { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#d6dbe0" }] },
    { featureType: "road", elementType: "labels", stylers: [{ visibility: "off" }] },
    { featureType: "administrative", elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
    { featureType: "administrative", elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
    { featureType: "administrative.land_parcel", elementType: "all", stylers: [{ visibility: "off" }] },

    // Rivers / Water (strong emphasis)
    { featureType: "water", elementType: "geometry.fill", stylers: [{ color: "#4AA8E8" }] },
    { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#0C4A6E" }] },
    { featureType: "water", elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }, { weight: 2.5 }] },

    // Rail / Subway lines (subtle trace) & stations (clear landmarks)
    { featureType: "transit.line", elementType: "geometry.fill", stylers: [{ color: "#cbd5e1" }, { weight: 1.5 }] },
    { featureType: "transit.line", elementType: "geometry.stroke", stylers: [{ visibility: "off" }] },
    { featureType: "transit.line", elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
    { featureType: "transit.line", elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }, { weight: 2 }] },
    { featureType: "transit.station.rail", elementType: "labels.icon", stylers: [{ visibility: "on" }, { saturation: 15 }, { lightness: -10 }] },
    { featureType: "transit.station.rail", elementType: "labels.text.fill", stylers: [{ color: "#334155" }] },
    { featureType: "transit.station.rail", elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }, { weight: 3 }] },
    { featureType: "transit.station.bus", elementType: "all", stylers: [{ visibility: "off" }] }
  ]
};
