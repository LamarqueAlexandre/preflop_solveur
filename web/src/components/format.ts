/** Number formatting shared by the strategy views (French locale). */

const percentNumber = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const bbNumber = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

/** A frequency in [0, 1] as a percentage, e.g. 0.3 → "30 %". */
export function formatFrequency(frequency: number): string {
  return `${percentNumber.format(frequency * 100)} %`;
}

/** An EV in bb with its sign, e.g. 0.4567 → "+0,46 bb"; unknown EV → "—". */
export function formatEv(ev: number | null | undefined): string {
  return ev === null || ev === undefined ? "—" : `${bbNumber.format(ev)} bb`;
}
