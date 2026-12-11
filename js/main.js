import { initNavigation } from "./nav.js";
import { initHomePage } from "./pages/home.js";
import { initFavoritesPage } from "./pages/favorites.js";

initNavigation();

// Jede Seite setzt data-page auf <body>, damit nur der passende Code startet
const pages = {
  home: initHomePage,
  favorites: initFavoritesPage,
};

pages[document.body.dataset.page]?.();
