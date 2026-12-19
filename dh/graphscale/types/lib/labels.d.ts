import * as THREE from 'three';
import type { GraphscapeConfig, NodeData, NodeStyle } from '../core/index';
/** Text rendered to a texture. `w`/`h` are in label units (texture pixels / resolution). */
export interface TextImage {
    texture: THREE.CanvasTexture;
    w: number;
    h: number;
}
export interface TextStyle {
    font: string;
    size: number;
    color: string;
    background: string | null;
    padding: number;
    maxChars: number;
}
export interface SubText {
    text: string;
    size: number;
    color: string;
}
/** Caches canvas textures for labels and cards. */
export declare class TextureCache {
    resolution: number;
    private map;
    constructor(resolution?: number);
    clear(): void;
    private make;
    /**
     * Label texture. `text` may contain line breaks; `sub` adds a smaller second block below
     * (its own size and color) that is also allowed to contain line breaks.
     */
    text(text: string, s: TextStyle, sub?: SubText): TextImage;
    /** Round badge with an arrow pointing to the upper right ("opens something"). One unit wide and high. */
    badge(color: string): TextImage;
    /** UML-like card: title in a header band, body lines below; a line `---` draws a separator. */
    card(node: NodeData, style: NodeStyle, cfg: GraphscapeConfig): TextImage;
}
