import type { GraphscapeConfig } from './config';
export interface HelpLine {
    keys: string;
    text: string;
}
/** The controls that are actually available with this configuration, for the help popover. */
export declare function helpLines(cfg: GraphscapeConfig, mac?: boolean, opts?: {
    hasViews?: boolean;
}): HelpLine[];
