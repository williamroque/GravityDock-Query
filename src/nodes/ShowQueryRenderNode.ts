import { RenderNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition } from '@gravitydock/types';
import { QueryCategory } from '../categories';

export class ShowQueryRenderNode extends RenderNode {
    readonly typeId = 'query-show-render';
    readonly displayName = 'Show Query Render';
    readonly description = 'Displays one or more query render objects directly in the node.';
    readonly category = QueryCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Render', acceptsType: ['core:query-render', 'core:query-render-array'] }
    ];

    readonly outputs: OutputDefinition[] = [
        { name: 'Render', outputType: 'core:query-render' }
    ];

    readonly properties: PropertyDefinition[] = [];

    async evaluate(inputs: Record<string, any>): Promise<Record<string, any>> {
        const renderInput = inputs['Render'];
        if (!renderInput) return {};

        if (Array.isArray(renderInput)) {
            return { Render: renderInput };
        }

        return { Render: renderInput, ...renderInput };
    }
}
