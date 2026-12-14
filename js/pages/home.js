/**
 * Startseite: Aktuelle Spiele aller Ligen mit Datumsauswahl, Filtern und Pagination.
 * Spiele der Lieblingsteams werden hervorgehoben und lassen sich separat filtern.
 */
import { CACHE_TTL, LEAGUES, LEAGUES_PER_PAGE } from "../config.js";
import { getMatchesByDate } from "../services/football.js";
import {
  getFavorites,
  onFavoritesChange,
  teamKey,
} from "../store/favorites.js";
import { el, render } from "../ui/dom.js";
import {
  emptyState,
  errorState,
  leagueGroup,
  loadingState,
  pagination,
  teamLogo,
} from "../ui/components.js";
import { formatDay, shiftDate, todayIso } from "../ui/format.js";

let favoriteKeys = new Set(getFavorites().map(teamKey));

const involvesFavorite = (match) =>
  favoriteKeys.has(teamKey(match.home)) ||
  favoriteKeys.has(teamKey(match.away));

const STATUS_FILTERS = {
  all: () => true,
  favorites: involvesFavorite,
  live: (match) => match.status === "in",
  upcoming: (match) => match.status === "pre",
  finished: (match) => match.status === "post",
};

const state = {
  date: todayIso(),
  filter: "all",
  league: "all",
  page: 1,
  groups: [],
  failed: [],
};

const dom = {
  section: document.getElementById("aktuelle-spiele"),
  list: document.getElementById("matches"),
  summary: document.getElementById("match-summary"),
  pagination: document.getElementById("pagination"),
  dateLabel: document.getElementById("date-label"),
  dateInput: document.getElementById("date-input"),
  prev: document.getElementById("date-prev"),
  next: document.getElementById("date-next"),
  today: document.getElementById("date-today"),
  chips: document.querySelectorAll("[data-filter]"),
  leagueSelect: document.getElementById("league-filter"),
  strip: document.getElementById("favorite-strip"),
};

/** Wendet Liga- und Statusfilter an und entfernt leere Ligen */
function getVisibleGroups() {
  const byStatus = STATUS_FILTERS[state.filter];
  return state.groups
    .filter(
      (group) => state.league === "all" || group.league.id === state.league,
    )
    .map((group) => ({ ...group, matches: group.matches.filter(byStatus) }))
    .filter((group) => group.matches.length > 0);
}

function renderSummary() {
  const matches = state.groups.flatMap((group) => group.matches);
  const live = matches.filter(STATUS_FILTERS.live).length;

  render(
    dom.summary,
    el("span", {}, el("strong", {}, matches.length), " Spiele"),
    el("span", {}, el("strong", {}, state.groups.length), " Ligen"),
    el(
      "span",
      { class: live > 0 ? "is-live" : "" },
      el("strong", {}, live),
      " live",
    ),
    state.failed.length > 0
      ? el(
          "span",
          { class: "summary__warning" },
          `Nicht geladen: ${state.failed.join(", ")}`,
        )
      : null,
  );
}

function renderMatches() {
  const groups = getVisibleGroups();
  const totalPages = Math.max(1, Math.ceil(groups.length / LEAGUES_PER_PAGE));
  state.page = Math.min(state.page, totalPages);

  renderSummary();

  if (groups.length === 0) {
    const text =
      state.groups.length === 0
        ? "An diesem Tag finden in den unterstützten Ligen keine Spiele statt."
        : state.filter === "favorites"
          ? "Deine Lieblingsteams spielen an diesem Tag nicht."
          : "Für diesen Filter gibt es keine Spiele.";
    render(dom.list, emptyState("Keine Spiele", text));
    render(dom.pagination);
    return;
  }

  const start = (state.page - 1) * LEAGUES_PER_PAGE;
  render(
    dom.list,
    groups
      .slice(start, start + LEAGUES_PER_PAGE)
      .map((group) => leagueGroup(group, involvesFavorite)),
  );
  render(dom.pagination, pagination(state.page, totalPages, goToPage));
}

function goToPage(page) {
  state.page = page;
  renderMatches();
  dom.section.scrollIntoView({ block: "start" });
}

/** Kurzübersicht der Lieblingsteams mit Link zum Anpassen */
function renderFavoriteStrip(favorites) {
  if (favorites.length === 0) {
    render(
      dom.strip,
      el("p", { class: "text-muted" }, "Du hast noch keine Lieblingsteams. "),
      el(
        "a",
        { class: "btn btn--primary btn--sm", href: "lieblingsteams/" },
        "Teams auswählen",
      ),
    );
    return;
  }
  render(
    dom.strip,
    el(
      "ul",
      { class: "fav-strip__list" },
      favorites.map((team) =>
        el(
          "li",
          { class: "fav-chip" },
          teamLogo(team.logo, team.name, 20),
          team.shortName ?? team.name,
        ),
      ),
    ),
    el(
      "a",
      { class: "btn btn--secondary btn--sm", href: "lieblingsteams/" },
      "Anpassen",
    ),
  );
}

function renderDate() {
  dom.dateLabel.textContent = formatDay(state.date);
  dom.dateInput.value = state.date;
  dom.today.disabled = state.date === todayIso();
}

async function loadMatches({ silent = false } = {}) {
  if (!silent) render(dom.list, loadingState("Spiele werden geladen …"));
  try {
    const { groups, failed } = await getMatchesByDate(state.date);
    state.groups = groups;
    state.failed = failed;
    renderMatches();
  } catch (error) {
    render(
      dom.list,
      errorState(error.message, () => loadMatches()),
    );
  }
}

function setDate(date) {
  if (!date || date === state.date) return;
  state.date = date;
  state.page = 1;
  renderDate();
  loadMatches();
}

function setFilter(filter) {
  state.filter = filter;
  state.page = 1;
  dom.chips.forEach((chip) => {
    const active = chip.dataset.filter === filter;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", String(active));
  });
  renderMatches();
}

function bindEvents() {
  dom.prev.addEventListener("click", () => setDate(shiftDate(state.date, -1)));
  dom.next.addEventListener("click", () => setDate(shiftDate(state.date, 1)));
  dom.today.addEventListener("click", () => setDate(todayIso()));
  dom.dateInput.addEventListener("change", (event) =>
    setDate(event.target.value),
  );
  dom.chips.forEach((chip) =>
    chip.addEventListener("click", () => setFilter(chip.dataset.filter)),
  );
  dom.leagueSelect.addEventListener("change", (event) => {
    state.league = event.target.value;
    state.page = 1;
    renderMatches();
  });
}

/** Läuft heute ein Spiel, werden die Resultate automatisch aktualisiert */
function startAutoRefresh() {
  setInterval(() => {
    const hasLive = state.groups.some((group) =>
      group.matches.some(STATUS_FILTERS.live),
    );
    if (state.date === todayIso() && hasLive && !document.hidden)
      loadMatches({ silent: true });
  }, CACHE_TTL.matchesToday);
}

export function initHomePage() {
  if (!dom.list) return;
  dom.leagueSelect.append(
    ...LEAGUES.map((league) => el("option", { value: league.id }, league.name)),
  );
  renderDate();
  renderFavoriteStrip(getFavorites());
  bindEvents();

  onFavoritesChange((favorites) => {
    favoriteKeys = new Set(favorites.map(teamKey));
    renderFavoriteStrip(favorites);
    renderMatches();
  });

  loadMatches();
  startAutoRefresh();
}
