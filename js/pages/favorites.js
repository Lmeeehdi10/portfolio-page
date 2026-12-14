/**
 * Seite "Lieblingsteams": Favoriten verwalten, neue Teams suchen und Tabellen anzeigen.
 */
import { renderFavoriteList } from "../features/favorite-list.js";
import { initStandings } from "../features/standings.js";
import { initTeamSearch } from "../features/team-search.js";
import { getFavorites, onFavoritesChange } from "../store/favorites.js";

export function initFavoritesPage() {
  const list = document.getElementById("favorite-list");
  if (!list) return;

  const search = initTeamSearch();
  const standings = initStandings();

  const update = (favorites) => {
    renderFavoriteList(list, favorites);
    standings.update(favorites);
  };

  update(getFavorites());

  onFavoritesChange((favorites) => {
    update(favorites);
    search.refresh();
  });
}
