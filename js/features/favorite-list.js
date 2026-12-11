/**
 * Liste der gespeicherten Lieblingsteams mit Sortieren und Entfernen.
 * Jede Karte kombiniert Daten aus beiden APIs:
 * Tabellenplatz und nächstes Spiel (ESPN) sowie Stadion und Gründungsjahr (TheSportsDB).
 */
import { MAX_FAVORITES, getLeague } from '../config.js';
import { getNextMatch, getStandings, getTeamInfo } from '../services/football.js';
import { moveFavorite, removeFavorite } from '../store/favorites.js';
import { el, render } from '../ui/dom.js';
import { emptyState, teamLogo } from '../ui/components.js';
import { formatShortDateTime } from '../ui/format.js';
import { showToast } from '../ui/toast.js';

function iconButton(label, symbol, onClick, disabled = false) {
  return el('button', { class: 'icon-btn', type: 'button', 'aria-label': label, title: label, disabled, onClick }, symbol);
}

const formatDiff = (value) => (value > 0 ? `+${value}` : String(value));

function statsList(row) {
  const stat = (label, value) => el('div', { class: 'fav-stat' }, el('dt', {}, label), el('dd', {}, value));
  return el(
    'dl',
    { class: 'fav-stats' },
    stat('Platz', `${row.rank}.`),
    stat('Punkte', row.points),
    stat('Spiele', row.played),
    stat('Tordiff.', formatDiff(row.goalDiff)),
  );
}

function nextMatchLine(team, match) {
  const isHome = match.home.id === team.id;
  const opponent = isHome ? match.away.name : match.home.name;
  return el(
    'p',
    { class: 'fav-next' },
    el('span', { class: 'fav-label' }, 'Nächstes Spiel'),
    el('span', {}, `${isHome ? 'Heim gegen' : 'Auswärts bei'} ${opponent}`),
    el('span', { class: 'text-muted' }, formatShortDateTime(match.kickoff)),
  );
}

function infoLine(info) {
  const parts = [
    info.stadium && `Stadion: ${info.stadium}`,
    info.founded && `Gegründet ${info.founded}`,
    info.location,
  ].filter(Boolean);
  return parts.length > 0 ? el('p', { class: 'fav-meta text-muted' }, parts.join(' · ')) : null;
}

/** Lädt die Details einer Karte. Fehlt eine Quelle, wird der Rest trotzdem angezeigt. */
async function loadDetails(team, slot) {
  const [standings, nextMatch, info] = await Promise.allSettled([
    getStandings(team.leagueId),
    getNextMatch(team.leagueId, team.id),
    getTeamInfo(team),
  ]);

  const row = standings.value?.flatMap((group) => group.rows).find((entry) => entry.teamId === team.id);

  render(
    slot,
    row ? statsList(row) : el('p', { class: 'text-muted' }, 'Tabellendaten nicht verfügbar.'),
    nextMatch.value ? nextMatchLine(team, nextMatch.value) : null,
    info.value?.found ? infoLine(info.value) : null,
  );
}

function favoriteCard(team, index, total) {
  const league = getLeague(team.leagueId);
  const details = el('div', { class: 'fav-card__body' }, el('span', { class: 'skeleton' }), el('span', { class: 'skeleton skeleton--short' }));
  loadDetails(team, details);

  return el(
    'li',
    { class: 'card fav-card' },
    el(
      'div',
      { class: 'fav-card__head' },
      teamLogo(team.logo, team.name, 48),
      el('div', { class: 'fav-card__title' }, el('h3', {}, team.name), el('span', { class: 'text-muted' }, league?.name ?? '')),
      el(
        'div',
        { class: 'fav-card__actions' },
        iconButton(`${team.name} nach oben verschieben`, '↑', () => moveFavorite(team, -1), index === 0),
        iconButton(`${team.name} nach unten verschieben`, '↓', () => moveFavorite(team, 1), index === total - 1),
        iconButton(`${team.name} entfernen`, '✕', () => showToast(removeFavorite(team).message)),
      ),
    ),
    details,
  );
}

/**
 * @param {HTMLElement} container
 * @param {Array} favorites
 */
export function renderFavoriteList(container, favorites) {
  const counter = document.getElementById('favorites-count');
  if (counter) counter.textContent = `${favorites.length} / ${MAX_FAVORITES}`;

  if (favorites.length === 0) {
    render(container, emptyState('Noch keine Lieblingsteams', 'Suche unten nach einem Team und speichere es mit „+ Favorit“.'));
    return;
  }

  render(container, el('ul', { class: 'fav-grid' }, favorites.map((team, index) => favoriteCard(team, index, favorites.length))));
}
