/**
 * Speichert die Lieblingsteams im localStorage.
 * Jede Änderung löst ein Event aus, damit alle Ansichten (auch in anderen Tabs)
 * automatisch aktualisiert werden.
 */
import { MAX_FAVORITES } from "../config.js";

const STORAGE_KEY = "tfp-favorites";
const CHANGE_EVENT = "favorites:change";

/** Eindeutiger Schlüssel eines Teams (Team-IDs sind pro Anbieter eindeutig) */
export const teamKey = (team) => `${team.provider}:${team.id}`;

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function save(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: list }));
}

export const getFavorites = () => load();

export const isFavorite = (team) =>
  load().some((favorite) => teamKey(favorite) === teamKey(team));

/**
 * Fügt ein Team hinzu.
 * @returns {{ ok: boolean, message: string }}
 */
export function addFavorite(team) {
  const list = load();
  if (list.some((favorite) => teamKey(favorite) === teamKey(team))) {
    return { ok: true, message: `${team.name} ist bereits gespeichert.` };
  }
  if (list.length >= MAX_FAVORITES) {
    return {
      ok: false,
      message: `Du kannst maximal ${MAX_FAVORITES} Lieblingsteams speichern.`,
    };
  }

  const { id, provider, leagueId, name, shortName, logo } = team;
  save([...list, { id, provider, leagueId, name, shortName, logo }]);
  return {
    ok: true,
    message: `${team.name} wurde zu deinen Lieblingsteams hinzugefügt.`,
  };
}

export function removeFavorite(team) {
  save(load().filter((favorite) => teamKey(favorite) !== teamKey(team)));
  return { ok: true, message: `${team.name} wurde entfernt.` };
}

export function toggleFavorite(team) {
  return isFavorite(team) ? removeFavorite(team) : addFavorite(team);
}

/** Verschiebt ein Team in der Reihenfolge um `offset` Positionen (-1 = nach oben) */
export function moveFavorite(team, offset) {
  const list = load();
  const from = list.findIndex(
    (favorite) => teamKey(favorite) === teamKey(team),
  );
  const to = from + offset;
  if (from < 0 || to < 0 || to >= list.length) return;
  [list[from], list[to]] = [list[to], list[from]];
  save(list);
}

/** Ruft `callback` bei jeder Änderung auf – auch wenn sie in einem anderen Tab passiert */
export function onFavoritesChange(callback) {
  window.addEventListener(CHANGE_EVENT, () => callback(load()));
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) callback(load());
  });
}
