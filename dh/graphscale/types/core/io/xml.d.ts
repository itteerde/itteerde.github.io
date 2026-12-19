/** Tiny dependency-free XML parser (elements, attributes, text, CDATA). Enough for GraphML/yEd. */
export interface XmlNode {
    name: string;
    attrs: Record<string, string>;
    children: XmlNode[];
    text: string;
}
export declare function decodeEntities(s: string): string;
export declare function escapeXml(s: string): string;
export declare function parseXml(src: string): XmlNode;
/** Element name without namespace prefix. */
export declare const localName: (n: XmlNode) => string;
export declare function childrenNamed(n: XmlNode, name: string): XmlNode[];
export declare function findFirst(n: XmlNode, pred: (c: XmlNode) => boolean): XmlNode | undefined;
export declare function findAll(n: XmlNode, pred: (c: XmlNode) => boolean, out?: XmlNode[]): XmlNode[];
