export function normalizeKey(key: string) {
  // remove underscores, hyphens, and spaces userName -> username
  const normalizedKey = key.toLowerCase().replace(/[_\-\s]/g, '');

  return normalizedKey;
}
