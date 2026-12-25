import { ExecuteNode } from '@gravitydock/types';
import type {
    GravityDockAPI,
    InputDefinition,
    OutputDefinition,
    PropertyDefinition
} from '@gravitydock/types';
import { QueryCategory } from '../categories';
import { collectFreeNoteCells, normalizeWidthPercent, resolveFreeNoteId } from './freeNoteUtils';

declare const gravityDock: GravityDockAPI;

export class AppendFreeNoteNode extends ExecuteNode {
    readonly typeId = 'query-append-free-note';
    readonly displayName = 'Append to Free Note';
    readonly description = 'Appends, prepends, or inserts markdown and image cells into an existing free note.';
    readonly category = QueryCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Note ID', acceptsType: 'core:string' },
        { name: 'Markdown', acceptsType: ['core:string', 'core:string-array'] },
        { name: 'Image', acceptsType: ['core:image', 'core:image-array'] }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Note ID', outputType: 'core:string' },
        { name: 'Cell IDs', outputType: 'core:string-array' }
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'freeNote', label: 'Free note', type: 'free-note' as const, defaultValue: '' },
        {
            name: 'position',
            label: 'Position',
            type: 'select' as const,
            options: [
                { value: 'append', label: 'Append to end' },
                { value: 'prepend', label: 'Prepend to start' },
                { value: 'index', label: 'Insert at index' }
            ],
            defaultValue: 'append'
        },
        { name: 'index', label: 'Insert index', type: 'number' as const, defaultValue: 0 },
        { name: 'appendToLastMarkdown', label: 'Append to last markdown cell', type: 'boolean' as const, defaultValue: false },
        { name: 'markdownSeparator', label: 'Markdown separator', type: 'string' as const, defaultValue: '\n\n' },
        { name: 'imageWidthPercent', label: 'Image width (%)', type: 'number' as const, defaultValue: 100 }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const noteId = resolveFreeNoteId(inputs, properties);
        if (!noteId) {
            throw new Error('Append to Free Note requires a target Free Note.');
        }
        if (!gravityDock.query?.addFreeNoteCells) {
            throw new Error('addFreeNoteCells API is not available.');
        }

        const widthPercent = normalizeWidthPercent(properties['imageWidthPercent']);
        const cells = collectFreeNoteCells(inputs, widthPercent);
        if (cells.length === 0) {
            return { 'Note ID': noteId, 'Cell IDs': [] };
        }

        const position = properties['position'] === 'prepend' || properties['position'] === 'index'
            ? properties['position']
            : 'append';
        const index = Number.isFinite(Number(properties['index'])) ? Math.trunc(Number(properties['index'])) : 0;
        const appendToLastMarkdown = Boolean(properties['appendToLastMarkdown']);
        const markdownSeparator = typeof properties['markdownSeparator'] === 'string'
            ? properties['markdownSeparator']
            : '\n\n';

        const result = await gravityDock.query.addFreeNoteCells(noteId, cells, {
            position,
            index,
            appendToLastMarkdown,
            markdownSeparator
        });

        return {
            'Note ID': result.note.id,
            'Cell IDs': result.cellIds
        };
    }
}
