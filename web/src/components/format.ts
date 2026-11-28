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

const gainNumber = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
  signDisplay: "exceptZero",
});
const pointsNumber = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/** An EV gain in bb, finer than `formatEv`, e.g. 0.0625 → "+0,063 bb"; unknown → "—". */
export function formatGain(gain: number | null | undefined, unit = "bb"): string {
  return gain === null || gain === undefined ? "—" : `${gainNumber.format(gain)} ${unit}`;
}

/** A frequency gap in percentage points, e.g. 0.5 → "+50 pts". */
export function formatGap(gap: number): string {
  const points = Math.abs(gap) < 0.0005 ? 0 : gap * 100;
  return `${pointsNumber.format(points)} pts`;
}

const lossNumber = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** An EV loss in bb, never negative and without sign, e.g. 0.1234 → "0,12 bb". */
export function formatLoss(loss: number): string {
  return `${lossNumber.format(Math.max(loss, 0))} bb`;
}
