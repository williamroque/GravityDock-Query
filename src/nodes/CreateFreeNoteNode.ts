import { ExecuteNode } from '@gravitydock/types';
import type {
    GravityDockAPI,
    InputDefinition,
    OutputDefinition,
    PropertyDefinition
} from '@gravitydock/types';
import { QueryCategory } from '../categories';
import { collectFreeNoteCells, normalizeWidthPercent } from './freeNoteUtils';

declare const gravityDock: GravityDockAPI;

export class CreateFreeNoteNode extends ExecuteNode {
    readonly typeId = 'query-create-free-note';
    readonly displayName = 'Create Free Note';
    readonly description = 'Creates a new free note in a project with optional markdown and image cells.';
    readonly category = QueryCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Title', acceptsType: 'core:string' },
        { name: 'Markdown', acceptsType: ['core:string', 'core:string-array'] },
        { name: 'Image', acceptsType: ['core:image', 'core:image-array'] }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Note ID', outputType: 'core:string' },
        { name: 'Cell IDs', outputType: 'core:string-array' }
    ];

    readonly properties: PropertyDefinition[] = [
        { name: 'title', label: 'Title', type: 'string' as const, defaultValue: 'Untitled' },
        { name: 'projectId', label: 'Project', type: 'project' as const, defaultValue: '', placeholder: 'Inbox' },
        { name: 'imageWidthPercent', label: 'Image width (%)', type: 'number' as const, defaultValue: 100 }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        if (!gravityDock.query?.createFreeNote) {
            throw new Error('createFreeNote API is not available.');
        }

        const inputTitle = typeof inputs['Title'] === 'string' ? inputs['Title'].trim() : '';
        const propTitle = typeof properties['title'] === 'string' ? properties['title'].trim() : '';
        const title = inputTitle || propTitle || 'Untitled';

        const rawProjectId = properties['projectId'];
        const projectId = (rawProjectId && rawProjectId !== '__all__') ? String(rawProjectId) : null;
        const widthPercent = normalizeWidthPercent(properties['imageWidthPercent']);
        const cells = collectFreeNoteCells(inputs, widthPercent);

        const result = await gravityDock.query.createFreeNote({
            title,
            projectId,
            cells
        });

        return {
            'Note ID': result.note.id,
            'Cell IDs': result.cellIds
        };
    }
}
