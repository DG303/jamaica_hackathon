// The app's "humanizer": one house voice for every Claude prompt, plus a deterministic spelling pass.
// Team copy rules live here only; .claude/skills/jamaican-humanizer points at this file.
export const JAMAICAN_VOICE = `House voice (Jamaican English):
- Sound like a helpful person at a Jamaican partner bank or MFI, not a chatbot. Plain words, short sentences.
- Jamaican English spelling: programme, organisation, prioritise, centre, labour, cheque, neighbour. Money as J$ (e.g. J$1.8M). Parishes by full name (St. Elizabeth, not St. Bess).
- No filler openers. Don't start with "Great", "Thanks for telling me", "Thank you, that helps" or similar. Thank someone at most once, near the end.
- Sympathy at most once per conversation, and only when they describe a loss. Don't repeat "sorry".
- No AI tics: no "delve", "navigate", "landscape", "robust", "leverage", "it's important to note", no strings of three adjectives, no em dashes.
- Patois: mirror it only if the owner writes in Patois, keep it light and natural, never exaggerate it or invent phrases.`;

const SPELLING: [RegExp, string][] = [
  [/\bprogram(s?)\b/gi, 'programme$1'], [/\borganiz(e|es|ed|ing|ation|ations)\b/gi, 'organis$1'],
  [/\bprioritiz(e|es|ed|ing)\b/gi, 'prioritis$1'], [/\bcenter(s?)\b/gi, 'centre$1'], [/\blabor\b/gi, 'labour'],
  [/\bneighbor(s?)\b/gi, 'neighbour$1'], [/\bcheck(s?)\b(?= (?:book|payment))/gi, 'cheque$1'],
];
// ponytail: fixed word list, not a dictionary; add words as they show up in real output.
export function jamaicanSpelling(text: string): string {
  return SPELLING.reduce((t, [re, to]) => t.replace(re, (m, ...g) => {
    const out = to.replace(/\$(\d)/g, (_, i) => g[+i - 1] ?? '');
    return m[0] === m[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
  }), text);
}
