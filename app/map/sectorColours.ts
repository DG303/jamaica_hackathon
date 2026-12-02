// Sector colours follow the sector, never its rank. Checked with the dataviz validator (all pairs, light mode):
// colourblind separation >= 11.6 ΔE, normal vision >= 18.4. "Other" is a light grey so it never reads as a sector.
export const SECTOR_COLOURS: Record<string, string> = {
  'Food & bakery': '#1f6f6f', 'Farming & fishing': '#0b2a62', 'Shop & retail': '#f7c513',
  Tourism: '#5ab8b8', Transport: '#b5651d', 'Trades & services': '#9c6bb8',
};
export const OTHER_COLOUR = '#e3e3e3';
