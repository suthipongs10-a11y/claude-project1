/**
 * The game's one UI typeface: Thai + Latin, self-hosted woff2 subsets (no font host at runtime), weights 400 and 600.
 * DOM text reads it through the CSS variable --fk-font (set below); Phaser canvas text uses UI_FONT_STACK.
 *
 * To swap the face: `npm i @fontsource/<id>`, point the four imports at it and change UI_FONT to its family name.
 */
import '@fontsource/anuphan/thai-400.css';
import '@fontsource/anuphan/latin-400.css';
import '@fontsource/anuphan/thai-600.css';
import '@fontsource/anuphan/latin-600.css';

export const UI_FONT = 'Anuphan';
export const UI_FONT_STACK = `'${UI_FONT}', sans-serif`;

if (typeof document !== 'undefined') document.documentElement.style.setProperty('--fk-font', `'${UI_FONT}'`);

/** resolves once both weights are loaded, so canvas text is never rasterised in a fallback face */
export function uiFontReady(): Promise<unknown> {
  const s = 'อัศวิน Knight 0123';
  return Promise.all([document.fonts.load(`400 20px '${UI_FONT}'`, s), document.fonts.load(`600 20px '${UI_FONT}'`, s)]);
}
