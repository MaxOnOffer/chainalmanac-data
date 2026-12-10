// Fetches the last 30 days of hourly readings from chainalmanac.com and merges them
// into monthly CSV files. Rows are keyed by time and market, so running it twice
// changes nothing. No dependencies; needs Node 20 or newer.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SETS = [
  { url: "https://chainalmanac.com/data/funding-history.csv", dir: "data/funding" },
  { url: "https://chainalmanac.com/data/bridge-cost-history.csv", dir: "data/bridge-costs" },
];
// The first three columns identify a row: time, then asset and venue, or the two chains.
const key = (line) => line.split(",", 3).join(",");

let added = 0;
for (const { url, dir } of SETS) {
  const res = await fetch(url, { headers: { "user-agent": "chainalmanac-data-updater" } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const [header, ...lines] = (await res.text()).trim().split("\n");
  if (!header.startsWith("measured_utc,") || lines.length < 100) throw new Error(`${url}: unexpected content`);
  const byMonth = new Map();
  for (const line of lines) {
    const month = line.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) throw new Error(`${url}: bad row ${line.slice(0, 60)}`);
    if (!byMonth.has(month)) byMonth.set(month, []);
    byMonth.get(month).push(line);
  }
  mkdirSync(dir, { recursive: true });
  for (const [month, fresh] of byMonth) {
    const file = `${dir}/${month}.csv`;
    const rows = new Map();
    if (existsSync(file)) {
      const [oldHeader, ...old] = readFileSync(file, "utf8").trim().split("\n");
      if (oldHeader !== header) throw new Error(`${file}: columns changed, merge by hand`);
      for (const line of old) rows.set(key(line), line);
    }
    const before = rows.size;
    for (const line of fresh) rows.set(key(line), line);
    added += rows.size - before;
    const sorted = [...rows.values()].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
    writeFileSync(file, [header, ...sorted].join("\n") + "\n");
    console.log(`${file}: ${sorted.length} rows (+${rows.size - before})`);
  }
}
console.log(`added ${added} rows`);
