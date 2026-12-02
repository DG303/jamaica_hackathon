import { getDb, insertNeed, needs, publications } from '../lib/db';
import { synthetic } from '../lib/synthetic';
import config from '../data/config.json';

const db = getDb();
db.delete(needs).run();
db.delete(publications).run();
for (const rec of synthetic(1, 800, config.melissaHit)) insertNeed(db, rec, true);
// publish(db)  // wired in by controller after Task 6 merges
console.log('seeded 800+ synthetic records');
