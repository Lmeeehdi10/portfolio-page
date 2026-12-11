/**
 * Teamsuche mit Formularvalidierung.
 * Teams werden pro Liga von der API geladen (24 h gecacht) und lokal gefiltert.
 */
import { LEAGUES, getLeague } from '../config.js';
import { getTeams } from '../services/football.js';
import { isFavorite, toggleFavorite } from '../store/favorites.js';
import { el, render } from '../ui/dom.js';
import { emptyState, errorState, loadingState, teamLogo } from '../ui/components.js';
import { showToast } from '../ui/toast.js';

const SELECTABLE_LEAGUES = LEAGUES.filter((league) => league.selectable);
const QUERY_PATTERN = /^[\p{L}\p{N} .'&-]*$/u;
const MAX_QUERY_LENGTH = 40;

/** Kleinbuchstaben ohne Akzente: "Atlético" → "atletico" */
const normalize = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Prüft die Eingaben des Suchformulars.
 * @returns {string} Fehlermeldung oder leerer String, wenn alles gültig ist
 */
export function validateSearch({ league, query }) {
  const value = query.trim();
  if (value.length > MAX_QUERY_LENGTH) return `Bitte höchstens ${MAX_QUERY_LENGTH} Zeichen eingeben.`;
  if (!QUERY_PATTERN.test(value)) return 'Bitte nur Buchstaben, Zahlen und Leerzeichen verwenden.';
  if (value.length === 1) return 'Bitte mindestens 2 Zeichen eingeben.';
  if (league === 'all' && value.length === 0) return 'Bitte einen Teamnamen eingeben oder eine Liga wählen.';
  return '';
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function initTeamSearch() {
  const form = document.getElementById('team-search');
  const leagueSelect = document.getElementById('search-league');
  const queryInput = document.getElementById('search-query');
  const errorText = document.getElementById('search-error');
  const results = document.getElementById('search-results');
  if (!form) return { refresh: () => {} };

  let lastTeams = null;
  let requestId = 0;

  leagueSelect.append(...SELECTABLE_LEAGUES.map((league) => el('option', { value: league.id }, `${league.name} (${league.country})`)));

  const values = () => ({ league: leagueSelect.value, query: queryInput.value });

  function showError(message) {
    errorText.textContent = message;
    queryInput.setAttribute('aria-invalid', String(Boolean(message)));
  }

  function onToggle(team) {
    const result = toggleFavorite(team);
    showToast(result.message, result.ok ? 'success' : 'error');
  }

  function teamCard(team) {
    const saved = isFavorite(team);
    return el(
      'li',
      { class: 'team-card' },
      teamLogo(team.logo, team.name, 40),
      el('div', { class: 'team-card__info' }, el('strong', {}, team.name), el('span', { class: 'text-muted' }, getLeague(team.leagueId).name)),
      el(
        'button',
        {
          class: `btn btn--sm ${saved ? 'btn--secondary' : 'btn--primary'}`,
          type: 'button',
          'aria-pressed': String(saved),
          title: saved ? 'Aus Lieblingsteams entfernen' : 'Zu Lieblingsteams hinzufügen',
          onClick: () => onToggle(team),
        },
        saved ? '✓ Gespeichert' : '+ Favorit',
      ),
    );
  }

  function renderResults() {
    if (!lastTeams) return render(results);
    if (lastTeams.length === 0) {
      return render(results, emptyState('Kein Team gefunden', 'Versuche einen anderen Namen oder wähle eine andere Liga.'));
    }
    render(results, el('ul', { class: 'team-grid' }, lastTeams.map(teamCard)));
  }

  async function search() {
    const { league, query } = values();
    const error = validateSearch({ league, query });
    showError(error);
    if (error) return;

    const currentRequest = ++requestId;
    const leagues = league === 'all' ? SELECTABLE_LEAGUES : [getLeague(league)];
    render(results, loadingState('Teams werden gesucht …'));

    try {
      const teamLists = await Promise.all(leagues.map((item) => getTeams(item.id)));
      if (currentRequest !== requestId) return; // eine neuere Suche läuft bereits
      const needle = normalize(query);
      lastTeams = teamLists
        .flat()
        .filter((team) => normalize(team.name).includes(needle) || normalize(team.shortName).includes(needle));
      renderResults();
    } catch (err) {
      if (currentRequest === requestId) render(results, errorState(err.message, search));
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    search();
  });

  leagueSelect.addEventListener('change', search);

  queryInput.addEventListener(
    'input',
    debounce(() => {
      const { league, query } = values();
      if (league === 'all' && query.trim() === '') {
        showError('');
        lastTeams = null;
        renderResults();
        return;
      }
      search();
    }, 300),
  );

  // Buttons aktualisieren, wenn sich die Favoriten ändern
  return { refresh: renderResults };
}
