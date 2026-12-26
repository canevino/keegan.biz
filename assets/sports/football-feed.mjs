import fs from "node:fs/promises";
import { ukrainianTable } from "./ukrainian-league.mjs";

const dataPath = new URL("./sports-data.json", import.meta.url);
const day = 86400000;
const eastern = { timeZone: "America/New_York" };
const date = new Intl.DateTimeFormat("en-US", { ...eastern, weekday: "short", month: "short", day: "numeric" });
const clock = new Intl.DateTimeFormat("en-US", { ...eastern, hour: "numeric", minute: "2-digit" });

async function get(path) {
  const response = await fetch("https://site.api.espn.com/apis/" + path, {
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("ESPN HTTP " + response.status);
  return response.json();
}

function label(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 128 || /[<>]/.test(value)) {
    throw new Error("Invalid team or competition");
  }
  return value;
}

function fixtures(payload, id) {
  if (Number(payload.team?.id) !== id || !Array.isArray(payload.events)) {
    throw new Error("Invalid schedule");
  }
  const now = Date.now();
  const games = [];
  for (const event of payload.events) {
    const match = event.competitions[0];
    const status = match.status.type;
    const live = status.state === "in";
    const time = Date.parse(event.date);
    if (!Number.isFinite(time)) throw new Error("Invalid kickoff");
    if (!live && status.name !== "STATUS_SCHEDULED") continue;
    if (time < now - (live ? 4 * 3600000 : 0) || time > now + 370 * day) continue;
    const side = role => match.competitors.find(c => c.homeAway === role).team;
    const home = side("home"), away = side("away");
    if (![Number(home.id), Number(away.id)].includes(id)) throw new Error("Wrong team");
    games.push({
      id: String(event.id), date: new Date(time).toISOString(),
      when: live ? "live" : date.format(time) + (event.timeValid === false ? "" : " · " + clock.format(time) + " ET"),
      status: live ? "live" : "scheduled",
      home: label(home.displayName), away: label(away.displayName),
      competition: label(event.league.shortName || event.league.name),
      league: event.league.slug
    });
  }
  return games.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
}

async function table(league, title, id) {
  if (league === "ua.upl" && id === 493) return ukrainianTable();
  if (!/^[a-z0-9.]+$/.test(league)) throw new Error("Invalid competition");
  const payload = await get("v2/sports/soccer/" + league + "/standings");
  const group = payload.children.find(g => g.standings.entries.some(e => Number(e.team.id) === id));
  if (!group) throw new Error("No table for this team");
  const rows = group.standings.entries.map(({ team, stats }, i) => {
    const stat = key => stats.find(s => s.name === key)?.value;
    const rank = stat("rank") ?? i + 1, points = stat("points"), played = stat("gamesPlayed");
    if (![rank, points, played].every(Number.isSafeInteger)) throw new Error("Invalid table");
    return { rank, team: label(team.shortDisplayName || team.displayName), points, played, highlight: Number(team.id) === id };
  });
  return { title, rows };
}

export async function updateFootball(teams) {
  const data = JSON.parse(await fs.readFile(dataPath, "utf8"));
  let count = 0;
  for (const [key, name, id, league, title] of teams) {
    const club = Boolean(title);
    try {
      const games = fixtures(await get("site/v2/sports/soccer/all/teams/" + id + "/schedule?fixture=true"), id);
      const active = club || games.some(g => Date.parse(g.date) <= Date.now() + 14 * day);
      const upcoming = games.filter(g => club || Date.parse(g.date) <= Date.now() + 21 * day);
      let standings = null;
      if (active && (club ? league : games[0]?.league)) {
        try {
          standings = await table(league || games[0].league, title || games[0].competition, id);
        } catch (error) {
          console.warn("::warning::" + name + " standings unavailable");
        }
      }
      data.football[key] = {
        active, team: name, shortName: name, updatedAt: new Date().toISOString(),
        upcoming: upcoming.map(({ league, ...game }) => game), standings
      };
      count++;
      console.log(name, upcoming.length, "fixtures", standings?.rows.length ?? 0, "rows");
    } catch (error) {
      console.warn("::warning::" + name + " schedule unavailable");
      data.football[key] = { active: club, team: name, shortName: name, upcoming: [], standings: null, unavailable: true };
    }
  }
  if (!count) throw new Error("All football schedules failed");
  data.updatedAt = new Date().toISOString();
  await fs.writeFile(dataPath, JSON.stringify(data, null, 2) + "\n");
}
