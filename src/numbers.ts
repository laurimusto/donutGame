/** 12 345 instead of 12345. */
export const thousands = (value: number): string => Math.round(value).toLocaleString("en").replaceAll(",", " ");
