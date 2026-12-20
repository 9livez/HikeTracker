import { resolveColor } from './colors';

function escapeXml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Converts standard #RGB, #RRGGBB, or #RRGGBBAA hex to KML AABBGGRR format
function convertHexToKmlColor(hex, opacity = 'FF') {
  if (typeof hex !== 'string') {
    return `${opacity}000000`.toUpperCase();
  }

  // Remove leading hash if present
  let cleanHex = hex.trim().replace(/^#/, '');

  // Handle 3-digit hex
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(char => char + char).join('');
  }

  // Handle 8-digit hex (#RRGGBBAA) by extracting RGB components and applying opacity
  if (cleanHex.length === 8) {
    cleanHex = cleanHex.slice(0, 6);
  }

  // Default to black if invalid
  if (!/^[0-9a-fA-F]{6}$/.test(cleanHex)) {
    return `${opacity}000000`.toUpperCase();
  }

  // Extract RGB components
  const r = cleanHex.substring(0, 2);
  const g = cleanHex.substring(2, 4);
  const b = cleanHex.substring(4, 6);

  // KML format is aabbggrr
  return `${opacity}${b}${g}${r}`.toUpperCase();
}

export function generateKML(routes) {
  let kmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>HikeTracker Export</name>
    <description>Exported routes from HikeTracker</description>
`;

  routes.forEach((route, index) => {
    // Collect all coordinates across all segments, deduplicating consecutive identical points
    const allCoords = [];
    (route.paths || []).forEach(segment => {
      segment.forEach(point => {
        const coord = `${point.lng},${point.lat},0`;
        if (allCoords.length === 0 || allCoords[allCoords.length - 1] !== coord) {
          allCoords.push(coord);
        }
      });
    });

    if (allCoords.length === 0) return; // Skip empty routes

    const color = resolveColor(route.style);
    const weight = route.style?.weight || 4;
    const kmlColor = convertHexToKmlColor(color, 'E6'); // E6 is ~90% opacity

    const styleId = escapeXml(`style-${route.id}`);
    const routeName = escapeXml(route.title || `Route ${index + 1}`);

    const descParts = [];
    if (route.date) descParts.push(`Date: ${route.date}`);
    if (route.rating) descParts.push(`Rating: ${route.rating}/5`);
    if (route.remarks) descParts.push(`Remarks: ${route.remarks}`);
    const descriptionXml = descParts.length > 0
      ? `\n      <description>${escapeXml(descParts.join('\n'))}</description>`
      : '';

    kmlContent += `
    <Style id="${styleId}">
      <LineStyle>
        <color>${kmlColor}</color>
        <width>${weight}</width>
      </LineStyle>
    </Style>
    <Placemark>
      <name>${routeName}</name>${descriptionXml}
      <styleUrl>#${styleId}</styleUrl>
      <LineString>
        <tessellate>1</tessellate>
        <coordinates>
          ${allCoords.join('\n          ')}
        </coordinates>
      </LineString>
    </Placemark>
`;
  });

  kmlContent += `  </Document>
</kml>`;

  return kmlContent;
}

export function downloadKML(routes) {
  const kmlString = generateKML(routes);
  const blob = new Blob([kmlString], { type: 'application/vnd.google-earth.kml+xml' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  let filename = `HikeTracker_Routes_${new Date().toISOString().split('T')[0]}.kml`;
  if (routes.length === 1 && routes[0].title) {
    const sanitizedTitle = routes[0].title
      .replace(/[\\/:*?"<>|]/g, '_')
      .trim()
      .replace(/^\.+|\.+$/g, '')
      .trim();
    if (sanitizedTitle) {
      filename = `HikeTracker_${sanitizedTitle}.kml`;
    }
  }
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
