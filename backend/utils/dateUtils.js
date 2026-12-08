/**
 * Parses a YYYY-MM-DD or ISO date string strictly and normalizes it to 00:00:00.000 UTC.
 * Returns null if the input is missing or invalid.
 */
function parseNormalizedUTCDate(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month - 1 &&
      dt.getUTCDate() === day
    ) {
      return dt;
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

/**
 * Returns today's calendar date normalized to midnight UTC so date comparisons
 * match client <input type="date"> values across timezones.
 */
function getTodayMidnightUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

module.exports = {
  parseNormalizedUTCDate,
  getTodayMidnightUTC,
};
