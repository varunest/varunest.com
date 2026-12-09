/** "2022" for one year, "2018 to 2022" across several, "" for none. */
export function yearRange(dates: Date[]): string {
  if (dates.length === 0) return "";
  const years = dates.map((d) => d.getUTCFullYear());
  const first = Math.min(...years);
  const last = Math.max(...years);
  return first === last ? `${first}` : `${first} to ${last}`;
}
