import { ExecuteNode } from '@gravitydock/types';
import type {
    GravityDockAPI,
    InputDefinition,
    OutputDefinition,
    PropertyDefinition
} from '@gravitydock/types';
import { QueryCategory } from '../categories';
import { resolveFreeNoteId } from './freeNoteUtils';

declare const gravityDock: GravityDockAPI;

export class DeleteFreeNoteCellNode extends ExecuteNode {
    readonly typeId = 'query-delete-free-note-cell';
    readonly displayName = 'Delete Free Note Cell';
    readonly description = 'Deletes a cell from a free note by cell ID or fallback cell index.';
    readonly category = QueryCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Note ID', acceptsType: 'core:string' },
        { name: 'Cell ID', acceptsType: 'core:string' },
        { name: 'Cell Index', acceptsType: 'core:number' }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Note ID', outputType: 'core:string' },
        { name: 'Deleted Cell ID', outputType: 'core:string' },
        { name: 'Deleted', outputType: 'core:boolean' }
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'freeNote', label: 'Free note', type: 'free-note' as const, defaultValue: '' },
        { name: 'cellIndex', label: 'Cell index (fallback)', type: 'number' as const, defaultValue: -1 }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const noteId = resolveFreeNoteId(inputs, properties);
        if (!noteId) {
            throw new Error('Delete Free Note Cell requires a target Free Note.');
        }
        if (!gravityDock.query?.deleteFreeNoteCell) {
            throw new Error('deleteFreeNoteCell API is not available.');
        }

        const cellId = typeof inputs['Cell ID'] === 'string' && inputs['Cell ID'].trim()
            ? inputs['Cell ID'].trim()
            : undefined;
        const rawIndex = inputs['Cell Index'] !== undefined && inputs['Cell Index'] !== null
            ? Number(inputs['Cell Index'])
            : Number(properties['cellIndex'] ?? -1);
        const cellIndex = cellId ? undefined : (Number.isFinite(rawIndex) ? Math.trunc(rawIndex) : -1);

        const result = await gravityDock.query.deleteFreeNoteCell(noteId, { cellId, cellIndex });

        return {
            'Note ID': noteId,
            'Deleted Cell ID': result.cellId || '',
            'Deleted': Boolean(result.deleted)
        };
    }
}
