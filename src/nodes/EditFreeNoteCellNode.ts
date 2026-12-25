import { ExecuteNode } from '@gravitydock/types';
import type {
    FreeNoteCellInput,
    GravityDockAPI,
    InputDefinition,
    OutputDefinition,
    PropertyDefinition
} from '@gravitydock/types';
import { QueryCategory } from '../categories';
import { normalizeWidthPercent, resolveFreeNoteId, unwrapSingleImage, unwrapSingleMarkdown } from './freeNoteUtils';

declare const gravityDock: GravityDockAPI;

export class EditFreeNoteCellNode extends ExecuteNode {
    readonly typeId = 'query-edit-free-note-cell';
    readonly displayName = 'Edit Free Note Cell';
    readonly description = 'Replaces a free note cell\'s markdown or image content, or appends to a markdown cell.';
    readonly category = QueryCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Note ID', acceptsType: 'core:string' },
        { name: 'Cell ID', acceptsType: 'core:string' },
        { name: 'Cell Index', acceptsType: 'core:number' },
        { name: 'Markdown', acceptsType: 'core:string' },
        { name: 'Image', acceptsType: 'core:image' }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Note ID', outputType: 'core:string' },
        { name: 'Cell ID', outputType: 'core:string' }
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'freeNote', label: 'Free note', type: 'free-note' as const, defaultValue: '' },
        {
            name: 'action',
            label: 'Action',
            type: 'select' as const,
            options: [
                { value: 'replace', label: 'Replace cell content' },
                { value: 'append-markdown', label: 'Append to markdown cell' }
            ],
            defaultValue: 'replace'
        },
        { name: 'cellIndex', label: 'Cell index (fallback)', type: 'number' as const, defaultValue: -1 },
        { name: 'markdownSeparator', label: 'Markdown separator', type: 'string' as const, defaultValue: '\n\n' },
        { name: 'imageWidthPercent', label: 'Image width (%)', type: 'number' as const, defaultValue: 100 }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const noteId = resolveFreeNoteId(inputs, properties);
        if (!noteId) {
            throw new Error('Edit Free Note Cell requires a target Free Note.');
        }
        if (!gravityDock.query?.updateFreeNoteCell) {
            throw new Error('updateFreeNoteCell API is not available.');
        }

        const cellId = typeof inputs['Cell ID'] === 'string' && inputs['Cell ID'].trim()
            ? inputs['Cell ID'].trim()
            : undefined;
        const rawIndex = inputs['Cell Index'] !== undefined && inputs['Cell Index'] !== null
            ? Number(inputs['Cell Index'])
            : Number(properties['cellIndex'] ?? -1);
        const cellIndex = cellId ? undefined : (Number.isFinite(rawIndex) ? Math.trunc(rawIndex) : -1);

        const md = unwrapSingleMarkdown(inputs['Markdown']);
        const img = unwrapSingleImage(inputs['Image']);
        const widthPercent = normalizeWidthPercent(properties['imageWidthPercent']);

        let cell: FreeNoteCellInput;
        if (md !== null) {
            cell = { kind: 'markdown', raw: md };
        } else if (img !== null) {
            cell = { kind: 'image', image: img, widthPercent };
        } else {
            throw new Error('Edit Free Note Cell requires either a Markdown or Image input.');
        }

        const mode = properties['action'] === 'append-markdown' ? 'append-markdown' : 'replace';
        const markdownSeparator = typeof properties['markdownSeparator'] === 'string'
            ? properties['markdownSeparator']
            : '\n\n';

        const updated = await gravityDock.query.updateFreeNoteCell({
            noteId,
            cellId,
            cellIndex,
            cell,
            mode,
            markdownSeparator
        });

        return {
            'Note ID': updated.noteId,
            'Cell ID': updated.cellId
        };
    }
}
