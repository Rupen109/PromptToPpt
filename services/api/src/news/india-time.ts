/**
 * The news desk lives on India's clock (UTC+5:30, no daylight saving): the "day" of a news item AND the hour it goes out are both read here,
 * so the two can never disagree again. (Until 2026-12-13 the day was India's but the 8 am check read the UTC clock: at midnight in India a new day
 * began while the UTC time was already past 02:30, so the item went out at about 00:10 India time instead of 8:00 am.)
 */
const INDIA_OFFSET_MS = 5.5 * 3_600_000
const inIndia = (d: Date) => new Date(d.getTime() + INDIA_OFFSET_MS)

/** the date in India, YYYY-MM-DD */
export const indiaDay = (d: Date) => inIndia(d).toISOString().slice(0, 10)
/** minutes since midnight in India (0..1439) */
export const indiaMinutes = (d: Date) => { const t = inIndia(d); return t.getUTCHours() * 60 + t.getUTCMinutes() }
