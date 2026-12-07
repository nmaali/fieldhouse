// Minimal types for the parts of culori 4 this package uses.
// culori ships no TypeScript types; this avoids an extra dependency.
declare module "culori" {
  export interface Color {
    mode: string;
    alpha?: number;
    [channel: string]: number | string | undefined;
  }
  export interface Oklch extends Color {
    mode: "oklch";
    l: number;
    c: number;
    h?: number;
  }
  export interface Rgb extends Color {
    mode: "rgb";
    r: number;
    g: number;
    b: number;
  }
  export interface P3 extends Color {
    mode: "p3";
    r: number;
    g: number;
    b: number;
  }
  export function parse(color: string): Color | undefined;
  export function converter(mode: "oklch"): (color: Color | string) => Oklch;
  export function converter(mode: "rgb"): (color: Color | string) => Rgb;
  export function converter(mode: "p3"): (color: Color | string) => P3;
  export function toGamut(dest: "rgb", mode: "oklch"): (color: Color) => Rgb;
  export function toGamut(dest: "p3", mode: "oklch"): (color: Color) => P3;
  export function formatHex(color: Color | string): string;
  export function formatHex8(color: Color | string): string;
  export function wcagContrast(a: Color | string, b: Color | string): number;
  export function differenceEuclidean(
    mode: "oklab",
  ): (a: Color | string, b: Color | string) => number;
  export function filterDeficiencyDeuter(
    severity: number,
  ): (color: Color | string) => Color;
  export function filterDeficiencyProt(
    severity: number,
  ): (color: Color | string) => Color;
}
