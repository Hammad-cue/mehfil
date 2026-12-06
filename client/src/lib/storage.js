const PREFIX = 'mehfil:';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or blocked (private mode): the app still works, it just forgets.
  }
}

/** Remember titles the user has been shown, so "another pick" avoids repeats. */
export function rememberSeen(key, titles, max = 40) {
  const seen = load(key, []);
  const next = [...titles, ...seen.filter((t) => !titles.includes(t))].slice(0, max);
  save(key, next);
  return next;
}
