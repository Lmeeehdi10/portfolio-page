/**
 * Ligatabellen der Lieblingsteams.
 * Pro Liga mit mindestens einem Favoriten gibt es einen Tab; Favoriten sind hervorgehoben.
 */
import { getLeague } from "../config.js";
import { getStandings } from "../services/football.js";
import { isFavorite } from "../store/favorites.js";
import { el, render } from "../ui/dom.js";
import {
  emptyState,
  errorState,
  loadingState,
  teamLogo,
} from "../ui/components.js";

const COLUMNS = [
  {
    label: "#",
    title: "Platz",
    value: (row) => row.rank,
    className: "col-rank",
  },
  { label: "Team", title: "Team", value: null, className: "col-team" },
  { label: "Sp", title: "Spiele", value: (row) => row.played },
  {
    label: "S",
    title: "Siege",
    value: (row) => row.won,
    className: "col-optional",
  },
  {
    label: "U",
    title: "Unentschieden",
    value: (row) => row.drawn,
    className: "col-optional",
  },
  {
    label: "N",
    title: "Niederlagen",
    value: (row) => row.lost,
    className: "col-optional",
  },
  {
    label: "Tore",
    title: "Tore",
    value: (row) => `${row.goalsFor}:${row.goalsAgainst}`,
    className: "col-optional",
  },
  {
    label: "TD",
    title: "Tordifferenz",
    value: (row) => (row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff),
  },
  {
    label: "Pkt",
    title: "Punkte",
    value: (row) => row.points,
    className: "col-points",
  },
];

function tableRow(row) {
  const favorite = isFavorite({ provider: row.provider, id: row.teamId });
  return el(
    "tr",
    {
      class: favorite ? "is-favorite" : null,
      style: row.noteColor ? `--zone:${row.noteColor}` : null,
    },
    COLUMNS.map((column) =>
      column.value
        ? el("td", { class: column.className ?? null }, column.value(row))
        : el(
            "td",
            { class: column.className },
            el(
              "span",
              { class: "table-team" },
              teamLogo(row.logo, row.name, 20),
              el("span", {}, row.shortName),
              favorite
                ? el(
                    "span",
                    { class: "star", "aria-label": "Lieblingsteam" },
                    "★",
                  )
                : null,
            ),
          ),
    ),
  );
}

/** Legende der farbigen Tabellenzonen (Champions League, Abstieg, …) */
function legend(rows) {
  const zones = new Map();
  rows
    .filter((row) => row.note)
    .forEach((row) => zones.set(row.note, row.noteColor));
  if (zones.size === 0) return null;
  return el(
    "ul",
    { class: "table-legend" },
    [...zones].map(([label, color]) =>
      el(
        "li",
        {},
        el("span", { class: "zone-dot", style: `--zone:${color}` }),
        label,
      ),
    ),
  );
}

function standingsTable(group, caption) {
  return el(
    "div",
    { class: "table-wrap" },
    el(
      "table",
      { class: "standings" },
      el("caption", { class: "visually-hidden" }, caption),
      el(
        "thead",
        {},
        el(
          "tr",
          {},
          COLUMNS.map((column) =>
            el(
              "th",
              {
                scope: "col",
                title: column.title,
                class: column.className ?? null,
              },
              column.label,
            ),
          ),
        ),
      ),
      el("tbody", {}, group.rows.map(tableRow)),
    ),
    legend(group.rows),
  );
}

export function initStandings() {
  const tabs = document.getElementById("standings-tabs");
  const panel = document.getElementById("standings-panel");
  if (!tabs || !panel) return { update: () => {} };

  let activeLeague = null;

  async function showLeague(leagueId) {
    activeLeague = leagueId;
    tabs.querySelectorAll('[role="tab"]').forEach((tab) => {
      const selected = tab.dataset.league === leagueId;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    const league = getLeague(leagueId);
    render(panel, loadingState(`Tabelle ${league.name} wird geladen …`));
    try {
      const groups = await getStandings(leagueId);
      if (activeLeague !== leagueId) return; // inzwischen anderer Tab gewählt
      render(
        panel,
        groups.map((group) => [
          groups.length > 1
            ? el("h3", { class: "table-group-title" }, group.name)
            : null,
          standingsTable(group, `Tabelle ${group.name}`),
        ]),
      );
    } catch (error) {
      render(
        panel,
        errorState(error.message, () => showLeague(leagueId)),
      );
    }
  }

  // Tastatursteuerung: Pfeiltasten wechseln zwischen den Tabs
  tabs.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    const all = [...tabs.querySelectorAll('[role="tab"]')];
    const index = all.indexOf(document.activeElement);
    if (index < 0) return;
    const next =
      all[
        (index + (event.key === "ArrowRight" ? 1 : -1) + all.length) %
          all.length
      ];
    next.focus();
    next.click();
  });

  /** Baut die Tabs anhand der Ligen der aktuellen Favoriten neu auf */
  function update(favorites) {
    const leagueIds = [...new Set(favorites.map((team) => team.leagueId))];

    if (leagueIds.length === 0) {
      render(tabs);
      render(
        panel,
        emptyState(
          "Keine Tabellen",
          "Sobald du ein Lieblingsteam speicherst, erscheint hier seine Ligatabelle.",
        ),
      );
      activeLeague = null;
      return;
    }

    render(
      tabs,
      leagueIds.map((id) =>
        el(
          "button",
          {
            class: "tab",
            type: "button",
            role: "tab",
            "aria-controls": "standings-panel",
            dataset: { league: id },
            onClick: () => showLeague(id),
          },
          getLeague(id).name,
        ),
      ),
    );
    showLeague(leagueIds.includes(activeLeague) ? activeLeague : leagueIds[0]);
  }

  return { update };
}
