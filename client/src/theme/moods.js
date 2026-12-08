// Each mood recolours the whole app. x = sad→happy, y = low→high energy (0–1).
export const MOODS = [
  {
    id: 'romantic', label: 'Romantic', x: 0.72, y: 0.4,
    bg: '#B8135F', deep: '#2B1A66', accent: '#5CE1E6', ink: '#FFF1F7', soft: '#E9DDF7',
    listenTitle: ['Late night', 'romance'],
  },
  {
    id: 'heartbreak', label: 'Heartbreak', x: 0.18, y: 0.26,
    bg: '#26306B', deep: '#0F1433', accent: '#9FB4FF', ink: '#EEF0FF', soft: '#CBD3F5',
    listenTitle: ['Songs for', 'the ache'],
  },
  {
    id: 'hype', label: 'Hype', x: 0.82, y: 0.84,
    bg: '#C93A0C', deep: '#3A0A0E', accent: '#FFE14D', ink: '#FFF6EC', soft: '#FFE2CF',
    listenTitle: ['Turn it', 'up'],
  },
  {
    id: 'chill', label: 'Chill', x: 0.62, y: 0.18,
    bg: '#0E7C77', deep: '#06302E', accent: '#B8FFDF', ink: '#EFFFFB', soft: '#CFF2EA',
    listenTitle: ['Slow', 'evenings'],
  },
  {
    id: 'nostalgic', label: 'Nostalgic', x: 0.36, y: 0.42,
    bg: '#9A5B2A', deep: '#3A2010', accent: '#FFD7A0', ink: '#FFF5E8', soft: '#F4E0CB',
    listenTitle: ['Back in', 'the day'],
  },
];

export const moodById = (id) => MOODS.find((m) => m.id === id) ?? MOODS[0];

/** The preset mood closest to a point on the mood pad. */
export function nearestMood(x, y) {
  let best = MOODS[0];
  let bestD = Infinity;
  for (const m of MOODS) {
    const d = (m.x - x) ** 2 + (m.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  return best;
}

export const REGIONS = ['Pakistani', 'Bollywood', 'Hollywood', 'World'];
export const LANGUAGES = ['Urdu', 'Punjabi', 'English'];
// Ids match the server's SERVICES: a lowercase piece of TMDB's provider name.
export const SERVICES = [
  { id: 'netflix', label: 'Netflix' },
  { id: 'prime video', label: 'Prime Video' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'zee5', label: 'Zee5' },
  { id: 'hbo max', label: 'HBO Max' },
  { id: 'mubi', label: 'MUBI' },
  { id: 'apple tv', label: 'Apple TV' },
];
export const WATCH_KINDS = [
  { id: 'film', label: 'Films' },
  { id: 'drama', label: 'Dramas' },
  { id: 'series', label: 'Series' },
];
