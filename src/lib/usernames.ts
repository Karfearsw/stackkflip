export type UsernameOptions = {
  prefix?: string;
  stripPrefixes?: string[];
  uniqueSuffix?: boolean;
};

const DEFAULT_STRIP_PREFIXES = ["leads", "lead"]; // remove any 'Leads' style prefixes

function stripKnownPrefixes(input: string, prefixes: string[]) {
  let result = input;
  for (const p of prefixes) {
    const re = new RegExp(`^${p}[_-]?`, "i");
    result = result.replace(re, "");
  }
  return result;
}

function sanitize(input: string) {
  // Keep alphanumerics and common separators; trim separators at ends
  let s = input.replace(/[^a-z0-9._-]/gi, "");
  s = s.replace(/^[._-]+|[._-]+$/g, "");
  return s || "user";
}

export function generateUsernameFromEmail(email: string, options: UsernameOptions = {}) {
  const {
    prefix = process.env.NEXT_PUBLIC_USERNAME_PREFIX || "",
    stripPrefixes = DEFAULT_STRIP_PREFIXES,
    uniqueSuffix = true,
  } = options;

  const localPart = (email || "").split("@")[0] || "user";
  const baseStripped = stripKnownPrefixes(localPart, stripPrefixes);
  const base = sanitize(baseStripped);
  const pre = prefix ? `${sanitize(prefix)}_` : "";
  const suffix = uniqueSuffix ? `_${Math.random().toString(36).slice(2, 6)}` : "";
  return `${pre}${base}${suffix}`;
}

export function sanitizeUsername(username: string, options: UsernameOptions = {}) {
  const { prefix = process.env.NEXT_PUBLIC_USERNAME_PREFIX || "", stripPrefixes = DEFAULT_STRIP_PREFIXES } = options;
  const stripped = stripKnownPrefixes(username || "user", stripPrefixes);
  const base = sanitize(stripped);
  const pre = prefix ? `${sanitize(prefix)}_` : "";
  return `${pre}${base}`;
}