// The rules of a fight that page and server have in common: what the auto mode may do, when life comes back, what a crowd is worth, and how much of him the great ones
// feel of somebody who has not learned a trade yet. Rules only; combat.js, mobs.js, auto.js and server/wild.mjs go by them.

/** the auto mode is a helper and not a master: so often it steps out of a red circle, and it never rolls out of one. Rolling is what hands are for */
export const DODGE = 0.35;
/** s without a blow given or taken until life begins to come back by itself. Whoever fights lives on what he has with him */
export const CALM = 8;
/** the auto mode sits down to rest below the first share of life, when nobody is after it, and gets up at the second */
export const REST = [0.4, 0.9];
/** a traveller without a trade against bosses and mini-bosses: so much of a blow of his (and of whoever he has with him) arrives, and so much harder he is hit. Nobody asks for a level: he simply is too weak */
export const GREEN = { give: 0.12, take: 1.6 };
/** foes of the ordinary kind that are after the same one, within r metres: for each of the others a blow counts so much more (hit), comes so much sooner (soon), and one is safe for so much shorter a
 *  moment after it (safe, s, down to least). No more than `most` of them count, and those below level `from` hardly do */
export const GANG = { from: 8, r: 8, most: 5, hit: 0.3, soon: 0.1, safe: 0.15, least: 0.25 };
/** how much faster bosses and mini-bosses are on their feet, with their hands and between two moves, and how much harder they hit */
export const SWIFT = 1.2, FORCE = 1.25;
/** whoever rolls through a blow of a great one at the last moment finds it open: so much more each blow does to it, for so many seconds */
export const OPEN = { k: 0.3, t: 2.5, wait: 0.9 };
/** the level somebody must have before the golem wakes near him */
export const WAKE = 10;
