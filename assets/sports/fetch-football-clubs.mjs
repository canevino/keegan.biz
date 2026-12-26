import { updateFootball } from "./football-feed.mjs";

await updateFootball([
  ["liverpool", "Liverpool", 364, "eng.1", "Premier League"],
  ["hearts", "Hearts", 262, "sco.1", "Premiership"],
  ["preston", "Preston", 394, "eng.2", "Championship"],
  ["fiorentina", "Fiorentina", 109, "ita.1", "Serie A"],
  ["shakhtar", "Shakhtar", 493, "ua.upl", "Ukrainian Premier League"]
]);
