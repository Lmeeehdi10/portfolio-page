/**
 * Vergleich der Lieblingsteams als Balkendiagramm (Chart.js).
 * Kombiniert die Tabellendaten mehrerer Ligen in einem Diagramm.
 */
import { getStandings } from '../services/football.js';
import { render } from '../ui/dom.js';
import { emptyState } from '../ui/components.js';

const METRICS = {
  ppg: { label: 'Punkte pro Spiel', value: (row) => (row.played ? +(row.points / row.played).toFixed(2) : 0) },
  points: { label: 'Punkte', value: (row) => row.points },
  goalsFor: { label: 'Geschossene Tore', value: (row) => row.goalsFor },
  goalsAgainst: { label: 'Gegentore', value: (row) => row.goalsAgainst },
  goalDiff: { label: 'Tordifferenz', value: (row) => row.goalDiff },
};

/** Liest Farben aus den CSS-Variablen, damit das Diagramm zum Design passt */
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Holt zu jedem Favoriten die passende Tabellenzeile (Tabellen werden pro Liga nur einmal geladen) */
async function loadRows(favorites) {
  const leagueIds = [...new Set(favorites.map((team) => team.leagueId))];
  const results = await Promise.allSettled(leagueIds.map((id) => getStandings(id)));
  const rowsByLeague = new Map(
    leagueIds.map((id, index) => [id, results[index].value?.flatMap((group) => group.rows) ?? []]),
  );

  return favorites
    .map((team) => rowsByLeague.get(team.leagueId).find((row) => row.teamId === team.id))
    .filter(Boolean);
}

export function initFavoritesChart() {
  const canvas = document.getElementById('favorites-chart');
  const wrapper = document.getElementById('chart-wrapper');
  const select = document.getElementById('chart-metric');
  if (!canvas || !wrapper || !select) return { update: () => {} };

  let chart = null;
  let rows = [];

  function draw() {
    const metric = METRICS[select.value];
    const data = {
      labels: rows.map((row) => row.shortName),
      datasets: [
        {
          label: metric.label,
          data: rows.map(metric.value),
          backgroundColor: cssVar('--color-accent'),
          hoverBackgroundColor: cssVar('--color-accent-strong'),
          borderRadius: 6,
          maxBarThickness: 48,
        },
      ],
    };

    if (chart) {
      chart.data = data;
      chart.update();
      return;
    }

    const grid = cssVar('--color-border');
    const text = cssVar('--color-text-muted');
    chart = new window.Chart(canvas, {
      type: 'bar',
      data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { title: (items) => rows[items[0].dataIndex].name } },
        },
        scales: {
          x: { ticks: { color: text }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: text }, grid: { color: grid } },
        },
      },
    });
  }

  select.addEventListener('change', () => rows.length > 0 && draw());

  async function update(favorites) {
    if (!window.Chart) {
      render(wrapper, emptyState('Diagramm nicht verfügbar', 'Chart.js konnte nicht geladen werden.'));
      return;
    }
    if (favorites.length < 2) {
      chart?.destroy();
      chart = null;
      wrapper.hidden = true;
      document.getElementById('chart-empty').hidden = false;
      return;
    }

    wrapper.hidden = false;
    document.getElementById('chart-empty').hidden = true;
    rows = await loadRows(favorites);
    draw();
  }

  return { update };
}
