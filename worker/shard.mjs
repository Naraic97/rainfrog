// The Worker's tests are one long file, and node can only share out whole files. This shares out the tests inside it:
// SHARD=2/4 runs the second quarter of them. With no SHARD they all run, as ever.
import test from 'node:test';
const [k, n] = (process.env.SHARD || '1/1').split('/').map(Number);
if (!(Number.isInteger(k) && Number.isInteger(n) && k >= 1 && k <= n)) throw new Error(`SHARD should look like 2/4, not ${process.env.SHARD}`);
let i = 0;
export default n === 1 ? test : (...a) => (i++ % n === k - 1 ? test(...a) : undefined);
