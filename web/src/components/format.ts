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

const amountNumber = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const comboNumber = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const exploitabilityNumber = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 });

/** An amount in bb without sign, e.g. 1.5 → "1,5 bb". */
export function formatBb(amount: number): string {
  return `${amountNumber.format(amount)} bb`;
}

/** A (possibly fractional) number of combos, rounded, e.g. 767.8 → "768 combos". */
export function formatCombos(combos: number): string {
  return `${comboNumber.format(combos)} combos`;
}

/** Exploitability as the API gives it (% of the starting pot), e.g. 0.123 → "0,123 % du pot". */
export function formatExploitability(percent: number): string {
  return `${exploitabilityNumber.format(percent)} % du pot`;
}
