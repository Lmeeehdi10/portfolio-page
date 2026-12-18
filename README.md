# portfolio-page

# The Football Page

Eine Fussball-Webseite als Einzelprojekt (Portfolio auf GitHub Pages).
Sie zeigt alle Spiele des Tages, lässt dich Lieblingsteams speichern und zeigt deren Ligatabellen.

**Live:** https://lmeeehdi10.github.io/portfolio-page/

## Funktionen

### Startseite – Aktuelle Spiele

- Alle Spiele und Ligen des gewählten Tages, gruppiert nach Wettbewerb
- Datumsnavigation (vorheriger/nächster Tag, Datumsauswahl, „Heute“)
- Filter nach Status (Alle, Live, Meine Teams, Anstehend, Beendet) und nach Liga
- Pagination (4 Ligen pro Seite)
- Automatische Aktualisierung, solange heute Spiele live laufen
- Spiele der Lieblingsteams sind hervorgehoben

### Lieblingsteams (`/lieblingsteams/`)

- Teamsuche über alle Ligen oder pro Liga, mit Formularvalidierung
- Favoriten speichern, sortieren und entfernen (bleiben im Browser gespeichert)
- Pro Team: Tabellenplatz, Punkte, nächstes Spiel, Stadion und Gründungsjahr
- Teamvergleich als Balkendiagramm (Chart.js), auch über mehrere Ligen hinweg
- Ligatabellen der Lieblingsteams mit Tabs, Zonenlegende und Hervorhebung

## Datenquellen (APIs)

| API                                                                           | Verwendung                                                   | Key                           |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------- |
| [ESPN](https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard) | Spiele, Resultate, Tabellen, nächstes Spiel                  | kein Key nötig                |
| [TheSportsDB](https://www.thesportsdb.com/)                                   | Schweizer Super League, Teamdetails (Stadion, Gründungsjahr) | öffentlicher Gratis-Key `123` |

Beide Antworten werden in ein **einheitliches Datenformat** umgewandelt (Adapter-Muster),
sodass die Oberfläche nicht wissen muss, woher die Daten stammen.

## Technik

- Reines HTML, CSS und JavaScript (ES-Module), kein Framework
- **CSS:** Design-Tokens (CSS-Variablen), Flexbox und Grid, Mobile-first mit Media Queries
- **Caching:** Antworten werden mit Ablaufzeit (TTL) im `localStorage` gespeichert,
  gleichzeitige Anfragen werden zusammengelegt
- **Fehlerbehandlung:** Timeout, automatischer Wiederholungsversuch, Fehlermeldung mit „Erneut versuchen“
- **Sicherheit:** Inhalte werden nur als Text ins DOM eingefügt (kein `innerHTML`)
- **Barrierefreiheit:** semantisches HTML, ARIA-Attribute, Tastatursteuerung der Tabs, Skip-Link
- **Bibliothek:** [Chart.js](https://www.chartjs.org/) für den Teamvergleich
