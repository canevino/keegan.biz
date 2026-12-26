const sources = [
  "https://upl.ua/en/tournaments/championship/432?id=432",
  "https://shakhtar.com/en/matchday/table/"
];

function requireValid(value) {
  if (!value) throw new Error("Invalid Ukrainian Premier League table");
}

function plain(cell) {
  return cell.replace(/<[^>]*>/g, "").replace(/&(?:laquo|raquo);/g, "").replace(/\s+/g, " ").trim();
}

function integer(value) {
  requireValid(/^-?\d{1,3}$/.test(value));
  return Number(value);
}

// The competition ID is season-specific. Fail closed at rollover.
export function parseTable(html, club, now = new Date()) {
  const year = now.getUTCFullYear() - Number(now.getUTCMonth() < 6);
  requireValid(year === 2026);
  if (club) {
    requireValid(/<select id="seasonSelect"[^>]*>\s*<option value="2026 - 2027" data-isended="False">2026\/27<\/option>/.test(html));
    requireValid(/<li class="horizontal-selector__item active">\s*<a href="#" data-team="First Team">/.test(html));
  } else {
    requireValid(html.includes("<title>Ukrainian Premier League (2026/27)</title>"));
    requireValid(html.includes('<option value="432" selected>2026/27</option>'));
  }
  const pattern = club
    ? /<h1[^>]*>Ukrainian Premier League<\/h1>\s*<table class="matchday-table">([\s\S]*?)<\/table>/g
    : /<table class="table table-gray table-num">([\s\S]*?)<\/table>/g;
  const tables = [...html.matchAll(pattern)];
  requireValid(tables.length === 1);
  const table = tables[0][1];
  const header = [...table.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map(m => plain(m[1]));
  requireValid(header.join(" ") === (club ? "P TEAM P W D L F A PTS" : "Pos. Team M W D L GF GA GD P"));
  const body = table.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1];
  requireValid(body && body.match(/<tr\b/g)?.length === 16);
  const names = new Set();
  const rows = [];
  let balance = 0, goals = 0, draws = 0;
  for (const [, row] of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(m => plain(m[1]));
    requireValid(cells.length === header.length);
    const rank = integer(cells[0]);
    const team = cells[1];
    requireValid(rank === rows.length + 1 && /^[\p{L}\d .’'-]{1,80}$/u.test(team));
    const name = team.normalize().toLowerCase();
    requireValid(!names.has(name));
    names.add(name);
    const [played, won, drawn, lost, gf, ga] = cells.slice(2, 8).map(integer);
    requireValid(Math.min(won, drawn, lost, gf, ga) >= 0 && played <= 30 && played === won + drawn + lost);
    if (!club) requireValid(integer(cells[8]) === gf - ga);
    // Accept only explicitly annotated deductions, never infer one from a discrepancy.
    const score = cells.at(-1).match(/^(-?\d{1,3})(?:\s*\(-(\d{1,2})\))?$/);
    requireValid(score);
    const points = integer(score[1]), deduction = Number(score[2] || 0);
    requireValid(points === 3 * won + drawn - deduction && points <= (rows.at(-1)?.points ?? Infinity));
    const highlight = team === (club ? "Shakhtar" : "Shakhtar Donetsk");
    if (!club) requireValid(highlight === row.includes('href="/en/clubs/view/28"'));
    balance += won - lost;
    goals += gf - ga;
    draws += drawn;
    rows.push({rank, team, points, played, highlight, ...(deduction ? {deduction, record: points + " (−" + deduction + ")"} : {})});
  }
  requireValid(rows.length === 16 && rows.filter(row => row.highlight).length === 1);
  requireValid(balance === 0 && goals === 0 && draws % 2 === 0);
  return rows;
}

export async function ukrainianTable() {
  for (const [index, url] of sources.entries()) {
    try {
      const response = await fetch(url, {signal: AbortSignal.timeout(15000), redirect: "error"});
      requireValid(response.ok);
      const rows = parseTable(await response.text(), index === 1);
      return {title: "Ukrainian Premier League", rows};
    } catch {
      console.warn("::warning::Could not verify standings from " + new URL(url).hostname);
    }
  }
  throw new Error("Ukrainian Premier League standings unavailable");
}
