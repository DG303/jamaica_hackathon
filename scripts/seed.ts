import { getDb, insertNeed, needs, publications } from '../lib/db';
import { synthetic } from '../lib/synthetic';
import config from '../data/config.json';

const COUNT = 800;
const db = getDb();
db.delete(needs).run();
db.delete(publications).run();
const recs = synthetic(1, COUNT, config.melissaHit);
let inserted = 0;
for (const rec of recs) { insertNeed(db, rec, true); inserted++; }
// publish(db)  // wired in by controller after Task 6 merges
console.log(`seeded ${inserted} synthetic records`);
