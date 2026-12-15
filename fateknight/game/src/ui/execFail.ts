/**
 * A server command that got no answer (offline, refused, a double press) never reaches its screen's callback.
 * Screens that keep a "busy" flag register a reset here so the flag cannot stay up for good; App.exec calls
 * execFailed() for every command that came back empty.
 */
const resets: (() => void)[] = [];
export const onExecFail = (f: () => void) => { resets.push(f); };
export const execFailed = () => { for (const f of resets) f(); };
