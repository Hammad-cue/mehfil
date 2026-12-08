// The five moods Mehfil understands. `describe` is what the AI is told;
// the client keeps its own copy of labels and colours.
export const MOODS = {
  romantic: { label: 'Romantic', describe: 'romantic, warm, tender, a little longing' },
  heartbreak: { label: 'Heartbreak', describe: 'heartbroken, aching, missing someone, melancholic' },
  hype: { label: 'Hype', describe: 'energetic, pumped up, ready to party or train' },
  chill: { label: 'Chill', describe: 'calm, relaxed, unwinding, at peace' },
  nostalgic: { label: 'Nostalgic', describe: 'nostalgic, wistful, remembering the old days' },
};

export const MOOD_IDS = Object.keys(MOODS);

export const WATCH_KINDS = {
  film: 'feature films only',
  drama: 'TV dramas / serials (for Pakistan this means Pakistani TV dramas like those on Hum TV, ARY or Geo)',
  series: 'streaming or web series (short-run shows, not daily serials)',
};

export const REGIONS = ['Pakistani', 'Bollywood', 'Hollywood', 'World'];
export const LANGUAGES = ['Urdu', 'Punjabi', 'English'];
// Lowercase pieces of TMDB provider names ("Netflix basic with Ads" matches "netflix").
export const SERVICES = ['netflix', 'prime video', 'zee5', 'hbo max', 'mubi', 'apple tv', 'youtube'];
