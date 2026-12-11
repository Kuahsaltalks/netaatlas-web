type Block = { h: string; p?: string[]; list?: string[]; qa?: [string, string][] };
type Doc = { title: string; brief: string[]; blocks: Block[] };
export function aboutDocs(mail: string): { about: { en: Doc; hi: Doc }; contact: { en: Doc; hi: Doc } };
