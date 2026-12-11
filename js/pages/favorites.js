/**
 * Seite "Lieblingsteams": Favoriten verwalten und neue Teams suchen.
 */
import { renderFavoriteList } from "../features/favorite-list.js";
import { initTeamSearch } from "../features/team-search.js";
import { getFavorites, onFavoritesChange } from "../store/favorites.js";

export function initFavoritesPage() {
  const list = document.getElementById("favorite-list");
  if (!list) return;

  const search = initTeamSearch();
  renderFavoriteList(list, getFavorites());

  onFavoritesChange((favorites) => {
    renderFavoriteList(list, favorites);
    search.refresh();
  });
}
