// Entry: the language is settled first (src/i18n.ts), then the game itself is loaded (src/boot.ts). The split is
// needed because the game's modules build text while they are being loaded, and English needs its dictionary by then.
import { loadLang } from './i18n';

void loadLang().then(() => import('./boot'));
