/* Fails when the end-to-end coverage report (npm run test:cov) is below the gate. Jest's own threshold option
 * cannot be used here: it breaks on the glob version this project pins for security reasons. */
const { total } = require('../coverage/coverage-summary.json');

const GATE = { lines: 90, statements: 90, branches: 88, functions: 80 };

const below = Object.entries(GATE).filter(([metric, minimum]) => total[metric].pct < minimum);
for (const [metric, minimum] of below)
  console.error(`Coverage of ${metric} is ${total[metric].pct}%, the gate is ${minimum}%`);
process.exit(below.length ? 1 : 0);
