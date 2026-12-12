import type { FreeNoteCellInput } from '@gravitydock/types';

export function resolveFreeNoteId(inputs: Record<string, any>, properties: Record<string, any>): string {
    const fromInput = inputs['Note ID'];
    if (typeof fromInput === 'string' && fromInput.trim()) {
        return fromInput.trim();
    }
    const fromProp = properties['freeNote'];
    return typeof fromProp === 'string' ? fromProp.trim() : '';
}

export function normalizeWidthPercent(raw: any): number {
    const num = Number(raw);
    if (!Number.isFinite(num)) return 100;
    return Math.max(10, Math.min(100, num));
}

export function unwrapSingleMarkdown(val: any): string | null {
    if (val === undefined || val === null) return null;
    if (typeof val === 'string') return val;
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    return null;
}

export function unwrapSingleImage(val: any): any | null {
    if (!val || typeof val !== 'object') return null;
    if (val.__image === 1 || val.__imageRef === 1) return val;
    if (val.Image && typeof val.Image === 'object') return unwrapSingleImage(val.Image);
    if (val.image && typeof val.image === 'object') return unwrapSingleImage(val.image);
    return null;
}

export function collectFreeNoteCells(inputs: Record<string, any>, widthPercent: number): FreeNoteCellInput[] {
    const cells: FreeNoteCellInput[] = [];

    const mdInput = inputs['Markdown'];
    const mdList = Array.isArray(mdInput) ? mdInput : [mdInput];
    for (const item of mdList) {
        const text = unwrapSingleMarkdown(item);
        if (text !== null) {
            cells.push({ kind: 'markdown', raw: text });
        }
    }

    const imgInput = inputs['Image'];
    const imgList = Array.isArray(imgInput) ? imgInput : [imgInput];
    for (const item of imgList) {
        const img = unwrapSingleImage(item);
        if (img !== null) {
            cells.push({ kind: 'image', image: img, widthPercent });
        }
    }

    return cells;
}
