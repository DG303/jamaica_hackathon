import { getDb, insertNeed, needs, publications } from '../lib/db';
import { synthetic } from '../lib/synthetic';
import config from '../data/config.json';

const COUNT = 800;
const db = getDb();
db.delete(needs).run();
db.delete(publications).run();
const recs = synthetic(1, COUNT, config.melissaHit);
for (const rec of recs) insertNeed(db, rec, true);
// publish(db)  // wired in by controller after Task 6 merges
console.log(`seeded ${recs.length} synthetic records`);
