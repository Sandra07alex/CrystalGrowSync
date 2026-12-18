import "server-only";

// Free-tier prompts may be used by the provider to improve its products, so
// people's names are swapped for placeholders before anything leaves our server
// and put back in the answer.

const EMPLOYEE = "[Employee]";

export interface Pseudonyms {
  mask: (text: string) => string;
  /** Puts names back in every string of an answer. */
  restore: <T>(value: T) => T;
}

export function pseudonymise(employeeName: string, everyone: string[]): Pseudonyms {
  const first = employeeName.split(" ")[0];
  const tokens = new Map<string, string>([
    [employeeName.toLowerCase(), EMPLOYEE],
    [first.toLowerCase(), EMPLOYEE],
  ]);
  const originals = new Map<string, string>([[EMPLOYEE, first]]);

  for (const name of everyone) {
    for (const part of [name, ...name.split(" ")]) {
      const k = part.toLowerCase();
      if (part.length < 3 || tokens.has(k)) continue;
      const token = `[Person ${originals.size}]`;
      tokens.set(k, token);
      originals.set(token, part);
    }
  }

  // Longest first, so a full name wins over its first name.
  const names = [...tokens.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `\\b(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
    "gi",
  );

  const restoreText = (s: string) => s.replace(/\[(?:Employee|Person \d+)\]/g, (t) => originals.get(t) ?? t);
  const restore = (v: unknown): unknown => {
    if (typeof v === "string") return restoreText(v);
    if (Array.isArray(v)) return v.map(restore);
    if (v && typeof v === "object") {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, restore(x)]));
    }
    return v;
  };

  return {
    mask: (text) => text.replace(pattern, (m) => tokens.get(m.toLowerCase()) ?? m),
    restore: <T,>(value: T) => restore(value) as T,
  };
}
