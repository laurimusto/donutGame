/** 12 345 instead of 12345. The space never breaks a line. */
export const thousands = (value: number): string => Math.round(value).toLocaleString("en").replaceAll(",", "\u00a0");
