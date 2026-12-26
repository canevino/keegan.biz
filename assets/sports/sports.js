(() => {
  "use strict";
  function check(valid) {
    if (!valid) throw new TypeError("Invalid sports data");
  }
  function text(value) {
    check(typeof value === "string" && value.length <= 512);
  }
  function list(value, max) {
    check(Array.isArray(value) && value.length <= max);
    return value;
  }
  function total(value) {
    if (value != null && value !== "") check(Number.isSafeInteger(value) && value >= 0);
  }
  function standings(table) {
    if (table == null) return;
    text(table.title);
    for (const row of list(table.rows, 128)) {
      check(Number.isSafeInteger(row.rank));
      text(row.team);
      if (row.highlight != null) check(typeof row.highlight === "boolean");
      if (row.record != null) text(row.record);
      else check(Number.isSafeInteger(row.points) || (typeof row.points === "string" && /^-?\d{1,6}$/.test(row.points)));
    }
  }
  function baseball(team) {
    if (team == null) return;
    check(typeof team.active === "boolean");
    standings(team.standings);
    for (const name of [team.team, team.shortName]) if (name != null) text(name);
    const game = team.game;
    if (game == null) return;
    check(["live", "final", "preview"].includes(game.status));
    text(game.away);
    text(game.home);
    for (const key of ["awayFull", "homeFull", "detail", "competition", "series", "seriesRecord", "upcomingTime"]) {
      if (game[key] != null) text(game[key]);
    }
    for (const side of ["home", "away"]) {
      for (const key of ["Score", "Hits", "Errors"]) total(game[side + key]);
      for (const inning of list(game.innings ?? [], 64)) total(inning[side]);
    }
  }
  async function loadSportsData(teams) {
    const response = await fetch("/assets/sports/sports-data.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Sports HTTP " + response.status);
    const data = await response.json();
    check(data.football && typeof data.football === "object" && !Array.isArray(data.football));
    const now = Date.now();
    for (const {key} of teams) {
      const club = data.football[key];
      if (club == null) continue;
      check(typeof club.active === "boolean");
      standings(club.standings);
      const games = list(club.upcoming, 128);
      club.upcoming = games.filter(game => {
        check(["live", "scheduled"].includes(game.status));
        for (const field of ["date", "when", "home", "away", "competition"]) text(game[field]);
        const time = Date.parse(game.date);
        check(Number.isFinite(time));
        return game.status === "live" ? time <= now && now - time <= 14400000 : time >= now;
      });
      // Baseball jobs also touch the global timestamp. Use each club's own refresh time.
      if (!club.updatedAt || !(Date.parse(club.updatedAt) >= now - 86400000)) {
        club.upcoming = [];
        club.standings = null;
        club.unavailable = true;
      }
    }
    baseball(data.baseball?.yankees);
    return data;
  }
  function parseYankeesSchedule(schedule) {
    const games = list(schedule.dates, 32).flatMap(day => list(day.games, 16));
    for (const game of games) {
      text(game.gameDate);
      check(Number.isFinite(Date.parse(game.gameDate)));
      check(["Preview", "Live", "Final"].includes(game.status.abstractGameState));
      text(game.gameType);
      check((game.teams.home.team.id === 147) !== (game.teams.away.team.id === 147));
      for (const side of ["home", "away"]) {
        const {team, score} = game.teams[side];
        check(Number.isSafeInteger(team.id));
        text(team.name);
        total(score);
        for (const key of ["abbreviation", "teamCode"]) if (team[key] != null) text(team[key]);
        for (const key of ["hits", "runs", "errors"]) total(game.linescore?.teams?.[side]?.[key]);
        for (const inning of list(game.linescore?.innings ?? [], 64)) total(inning[side]?.runs);
      }
      for (const value of [game.seriesDescription, game.venue?.name, game.status.detailedState,
        game.seriesStatus?.result, game.seriesStatus?.shortName, game.seriesStatus?.seriesStatus,
        game.linescore?.inningState, game.linescore?.halfInning, game.linescore?.currentInningOrdinal]) {
        if (value != null) text(value);
      }
    }
    return games;
  }
  window.keeganSports = { loadSportsData, parseYankeesSchedule };
})();
