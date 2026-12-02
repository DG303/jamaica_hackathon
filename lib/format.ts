export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const jmd = (n: number) => n >= 1e6 ? `J$${(n / 1e6).toFixed(1)}M` : `J$${Math.round(n / 1e3)}k`;
