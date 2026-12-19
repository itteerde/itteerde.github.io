/** Parsing and formatting of colors as `#RRGGBB`, the notation used in HTML and CSS. */
export type Rgb = [number, number, number];
export declare function rgbToHex(r: number, g: number, b: number): string;
export declare function hexToRgb(hex: string): Rgb | null;
/**
 * Reads what people paste or type: `#abc`, `#aabbcc`, `aabbcc`, `#aabbccdd` (alpha is dropped), `rgb(10, 20, 30)`,
 * `rgb(10 20 30)`, `rgba(10,20,30,0.5)` (alpha dropped). Returns `#RRGGBB` in upper case, or null if it is not a color.
 * Color names such as "red" are not handled here (they need a browser).
 */
export declare function normalizeColor(text: string): string | null;
