/**
 * Adapter für TheSportsDB.
 * Liefert die Spiele der Schweizer Super League und Zusatzinfos zu Teams
 * (Stadion, Gründungsjahr, Beschreibung). Die Daten werden in dasselbe
 * Format wie beim ESPN-Adapter umgewandelt.
 */
import { API, getLeague } from "../config.js";
import { fetchJson } from "./http.js";

const PROVIDER = "sportsdb";
const FINISHED = ["FT", "AET", "PEN", "Match Finished"];
const STATUS_TEXT = {
  PST: "Postponed",
  CANC: "Canceled",
  ABD: "Abandoned",
  AET: "AET",
  PEN: "FT-Pens",
};

function mapStatus(event) {
  const code = event.strStatus ?? "NS";
  const text = STATUS_TEXT[code];
  if (FINISHED.includes(code))
    return { status: "post", statusText: text ?? "FT" };
  if (code === "NS" || text || event.intHomeScore === null)
    return { status: "pre", statusText: text ?? "" };
  return { status: "in", statusText: code };
}

function competitor(event, side) {
  const score = event[`int${side}Score`];
  const other = event[`int${side === "Home" ? "Away" : "Home"}Score`];
  const badge = event[`str${side}TeamBadge`];
  return {
    id: String(event[`id${side}Team`]),
    provider: PROVIDER,
    name: event[`str${side}Team`],
    logo: badge ? `${badge}/tiny` : "",
    score,
    winner: score !== null && other !== null && Number(score) > Number(other),
  };
}

function normalizeEvent(event) {
  // Zeitstempel von TheSportsDB sind in UTC, aber ohne Zeitzonen-Angabe
  const kickoff = event.strTimestamp
    ? `${event.strTimestamp}Z`
    : `${event.dateEvent}T${event.strTime ?? "00:00:00"}Z`;

  return {
    id: `${PROVIDER}-${event.idEvent}`,
    kickoff: new Date(kickoff).toISOString(),
    ...mapStatus(event),
    venue: event.strVenue ?? "",
    home: competitor(event, "Home"),
    away: competitor(event, "Away"),
  };
}

/** Spiele einer Liga an einem Datum (Format YYYY-MM-DD) */
export async function fetchScoreboard(leagueId, date) {
  const { providerId } = getLeague(leagueId);
  const data = await fetchJson(
    `${API.sportsDb}/eventsday.php?d=${date}&l=${providerId}`,
  );
  return (data.events ?? [])
    .map(normalizeEvent)
    .sort((a, b) => new Date(a.kickoff) - new Date(b.kickoff));
}

async function searchTeam(name) {
  const data = await fetchJson(
    `${API.sportsDb}/searchteams.php?t=${encodeURIComponent(name)}`,
  );
  return (data.teams ?? []).find((team) => team.strSport === "Soccer") ?? null;
}

/**
 * Zusatzinformationen zu einem Team. Probiert zuerst den vollen, dann den kurzen Namen.
 * @returns {{ found: boolean, stadium?, founded?, location?, website?, description? }}
 */
export async function fetchTeamInfo({ name, shortName }) {
  let team = await searchTeam(name);
  if (!team && shortName && shortName !== name)
    team = await searchTeam(shortName);
  if (!team) return { found: false };

  return {
    found: true,
    stadium: team.strStadium || "",
    founded: team.intFormedYear || "",
    location: team.strLocation || "",
    website: team.strWebsite || "",
    description: team.strDescriptionDE || team.strDescriptionEN || "",
  };
}
