// Exchange rates for purchases typed in another currency. The rate is the
// published daily rate (Frankfurter, European Central Bank figures) for the
// date spent, or the latest one when there is no date or it is in the future.
// Only the currency and the date are sent.

const RATE_API = "https://api.frankfurter.dev/v1";
const REQUEST_TIMEOUT_MS = 10_000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class BudgetRateError extends Error {}

// How many NZD one unit of the currency was worth on that date.
export async function fetchNzdRate(currency: string, date: string | null, now = new Date()): Promise<number> {
  const today = now.toISOString().slice(0, 10);
  const day = date && DATE_PATTERN.test(date) && date <= today ? date : "latest";
  try {
    const response = await fetch(`${RATE_API}/${day}?base=${encodeURIComponent(currency)}&symbols=NZD`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rate = Number(((await response.json()) as { rates?: { NZD?: unknown } }).rates?.NZD);
    if (!Number.isFinite(rate) || rate <= 0) throw new Error("no NZD rate in the reply");
    return rate;
  } catch (error) {
    throw new BudgetRateError(`The ${currency} exchange rate could not be fetched (${error instanceof Error ? error.message : String(error)}).`);
  }
}
