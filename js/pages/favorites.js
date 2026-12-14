/**
 * Seite "Lieblingsteams": Favoriten verwalten, neue Teams suchen,
 * Teams vergleichen und Tabellen anzeigen.
 */
import { renderFavoriteList } from "../features/favorite-list.js";
import { initFavoritesChart } from "../features/favorites-chart.js";
import { initStandings } from "../features/standings.js";
import { initTeamSearch } from "../features/team-search.js";
import { getFavorites, onFavoritesChange } from "../store/favorites.js";

export function initFavoritesPage() {
  const list = document.getElementById("favorite-list");
  if (!list) return;

  const search = initTeamSearch();
  const standings = initStandings();
  const chart = initFavoritesChart();

  const update = (favorites) => {
    renderFavoriteList(list, favorites);
    standings.update(favorites);
    chart.update(favorites);
  };

  update(getFavorites());

  onFavoritesChange((favorites) => {
    update(favorites);
    search.refresh();
  });
}
