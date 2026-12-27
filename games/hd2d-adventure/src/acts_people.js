// Friends. One part of src/acts.js, which says how an act looks; what they do is in social.js, which works without a server and without this file too.
// The words between two pages (who asked, who said yes) are no business of the server's: a list of friends is worth nothing, it only has to be a clean one.
import { add } from './acts.js';
import { PAL } from './social.js';

add(Object.fromEntries(Object.entries(PAL).map(([k, f]) => [k, ({ t }, ...a) => f(t, ...a)])));
