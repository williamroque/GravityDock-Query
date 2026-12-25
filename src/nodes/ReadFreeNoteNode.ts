import { ExecuteNode } from '@gravitydock/types';
import type {
    GravityDockAPI,
    InputDefinition,
    OutputDefinition,
    PropertyDefinition,
    TRImage
} from '@gravitydock/types';
import { QueryCategory } from '../categories';

declare const gravityDock: GravityDockAPI;

const EMPTY_OUTPUTS = {
    'Markdown': [] as string[],
    'Images': [] as TRImage[],
    'Query Renders': [] as any[],
    'Cell IDs': [] as string[]
};

export class ReadFreeNoteNode extends ExecuteNode {
    readonly typeId = 'query-read-free-note';
    readonly displayName = 'Read Free Note';
    readonly description = 'Reads a free note and outputs its markdown cells, images, query renders, and cell IDs.';
    readonly category = QueryCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [];

    readonly outputs: OutputDefinition[] = [
        { name: 'Markdown', outputType: 'core:string-array' },
        { name: 'Images', outputType: 'core:image-array' },
        { name: 'Query Renders', outputType: 'core:query-render-array' },
        { name: 'Cell IDs', outputType: 'core:string-array' }
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'freeNote', label: 'Free note', type: 'free-note' as const, defaultValue: '' }
    ];

    async evaluate(_inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const noteId = String(properties['freeNote'] || '').trim();
        if (!noteId || !gravityDock.query.getFreeNote) {
            return EMPTY_OUTPUTS;
        }

        const noteData = await gravityDock.query.getFreeNote(noteId);
        if (!noteData || !Array.isArray(noteData.cells)) {
            return EMPTY_OUTPUTS;
        }

        const markdown: string[] = [];
        const images: TRImage[] = [];
        const queryRenders: any[] = [];
        const cellIds: string[] = [];

        for (const cell of noteData.cells) {
            if (cell.id) {
                cellIds.push(String(cell.id));
            }
            const content = cell.contentJson || {};

            if (cell.kind === 'markdown' || cell.kind === 'text') {
                markdown.push(String(content.raw ?? ''));
            } else if (cell.kind === 'image') {
                if (cell.decodedImage && cell.decodedImage.__image === 1) {
                    const img = cell.decodedImage;
                    const data = img.data instanceof Uint8Array ? img.data : new Uint8Array(img.data);
                    images.push({ ...img, data });
                }
            } else if (cell.kind === 'live') {
                queryRenders.push({
                    type: 'core:query-render',
                    content: {
                        render: content.render || { type: 'table' },
                        data: content.data || { columns: [], rows: [] },
                        ir: content.ir
                    }
                });
            }
        }

        return {
            'Markdown': markdown,
            'Images': images,
            'Query Renders': queryRenders,
            'Cell IDs': cellIds
        };
    }
}
