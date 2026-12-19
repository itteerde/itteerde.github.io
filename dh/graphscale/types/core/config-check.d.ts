/**
 * Checks a (partial) configuration for values that cannot work, such as `"_self"` instead of `"self"`,
 * a number given as text, or a layout name that does not exist, and for keys that are not options at all.
 * `sanitizeConfig` also returns a copy without the invalid values, so they fall back to the defaults.
 */
export interface ConfigProblem {
    /** Dotted path, e.g. `links.target`. */
    path: string;
    /** Sentence for the user, including a suggestion when one is obvious. */
    message: string;
}
/** The option that was most likely meant: same letters ignoring case and punctuation, or at most two typos away. */
export declare function suggest(input: string, options: readonly string[]): string | undefined;
/** The configuration without invalid values, plus one message per problem. */
export declare function sanitizeConfig<T>(config: T): {
    config: T;
    problems: ConfigProblem[];
};
export declare const findInvalidValues: (config: unknown) => ConfigProblem[];
/** Keys that are not options, each with a "did you mean" when a similar option exists. */
export declare function describeUnknownKeys(config: unknown, defaults?: unknown, path?: string): string[];
