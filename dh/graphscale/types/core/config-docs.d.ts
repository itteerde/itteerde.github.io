import { type DeepPartial, type GraphscapeConfig } from './config';
/**
 * One line of documentation per configuration key (dotted path). Used to write the commented configuration
 * the editor shows, so every option is explained where it is edited. A test makes sure no key is missing.
 */
export declare const CONFIG_DOCS: Record<string, string>;
/** Pretty prints a configuration as JSON with a comment above every documented key. */
export declare function configToJsonc(config: object, header?: boolean): string;
/** Removes // and block comments and trailing commas (string aware). */
export declare function stripJsonComments(text: string): string;
export declare function parseJsonc(text: string): unknown;
/** The parts of `value` that differ from `base` (objects are compared key by key, everything else by value). */
export declare function diffConfig(base: unknown, value: unknown): Record<string, unknown>;
/**
 * The user configuration to apply for a parsed skin (or for the full text of the configuration dialog):
 * only what differs from the defaults and the theme, with the theme itself kept. The theme has to be added by hand:
 * it is the baseline of the comparison, so it never shows up as a difference and would otherwise fall back to "light".
 * `presets` (settings a host application needs, such as the editor) are merged underneath and win only where the
 * file does not say otherwise.
 */
export declare function minimalUserConfig(parsed: DeepPartial<GraphscapeConfig>, presets?: DeepPartial<GraphscapeConfig>): DeepPartial<GraphscapeConfig>;
/** Paths in `value` that are not configuration options (typos), for example "node.sizee". */
export declare function findUnknownKeys(value: unknown, defaults?: unknown, path?: string): string[];
/** Option paths of the defaults that have no documentation (used by the tests). */
export declare function undocumentedConfigPaths(): string[];
