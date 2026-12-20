export const PRESET_COLORS = [
  '#4548ed', // Indigo
  '#d61919', // Red
  '#ffb73b', // Amber
  '#03ac73', // Emerald
  '#0caffa', // Sky Blue
  '#af58ff', // Violet
  '#ff4ea7', // Pink
  '#84cc16'  // Lime
];

/**
 * Resolves the actual hex color from the style object.
 * Prioritizes colorIndex to ensure the route follows the current palette.
 * Defensively handles a bare hex string or valid numeric palette index.
 */
export function resolveColor(style) {
  if (style === undefined || style === null) return PRESET_COLORS[0];

  if (typeof style === 'number') {
    if (Number.isInteger(style) && style >= 0 && style < PRESET_COLORS.length) {
      return PRESET_COLORS[style];
    }
    return PRESET_COLORS[0];
  }

  if (typeof style === 'string') {
    const trimmed = style.trim();
    if (trimmed.startsWith('#')) {
      return trimmed;
    }
    const parsedIndex = Number(trimmed);
    if (trimmed !== '' && Number.isInteger(parsedIndex) && parsedIndex >= 0 && parsedIndex < PRESET_COLORS.length) {
      return PRESET_COLORS[parsedIndex];
    }
    return PRESET_COLORS[0];
  }

  // 1. Check for colorIndex first (Priority)
  if (style.colorIndex !== undefined && style.colorIndex !== null) {
    const index = parseInt(style.colorIndex, 10);
    if (!isNaN(index) && index >= 0 && index < PRESET_COLORS.length) {
      return PRESET_COLORS[index];
    }
  }

  // 2. Fallback to hex color if index is missing or invalid
  if (style.color && typeof style.color === 'string' && style.color.startsWith('#')) {
    return style.color;
  }

  // 3. Last resort fallback to first palette color
  return PRESET_COLORS[0];
}

/**
 * Ensures a route has a colorIndex, snapping it from hex if necessary.
 * Used during import/load to fix legacy or external data.
 */
export function ensureColorIndex(style) {
  if (!style || typeof style !== 'object') return { colorIndex: 0, color: PRESET_COLORS[0] };

  // If already has a valid index, normalize to the current palette hex
  if (style.colorIndex !== undefined && style.colorIndex !== null) {
    const idx = parseInt(style.colorIndex, 10);
    if (!isNaN(idx) && idx >= 0 && idx < PRESET_COLORS.length) {
      return { ...style, colorIndex: idx, color: PRESET_COLORS[idx] };
    }
  }

  // Try to snap hex to palette (case-insensitive, normalizing legacy 8-digit #rrggbbff -> #rrggbb)
  const normalizedHex = typeof style.color === 'string'
    ? style.color.trim().toLowerCase().slice(0, 7)
    : '';
  const foundIndex = PRESET_COLORS.findIndex(
    preset => preset.toLowerCase() === normalizedHex
  );
  if (foundIndex !== -1) {
    return { ...style, colorIndex: foundIndex, color: PRESET_COLORS[foundIndex] };
  }

  // If not in palette, default to index 0
  return { ...style, colorIndex: 0, color: PRESET_COLORS[0] };
}
