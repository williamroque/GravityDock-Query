import { RunQueryNode } from './nodes/RunQueryNode';
import { WatchTemplateNode } from './nodes/WatchTemplateNode';
import { RenderQueryNode } from './nodes/RenderQueryNode';
import { UnpackRecordNode } from './nodes/UnpackRecordNode';
import { BuildRecordNode } from './nodes/BuildRecordNode';
import { FromDataframeNode } from './nodes/FromDataframeNode';
import { CreateRecordNode } from './nodes/CreateRecordNode';
import { GetByIdNode } from './nodes/GetByIdNode';
import { ReadFreeNoteNode } from './nodes/ReadFreeNoteNode';
import { CreateFreeNoteNode } from './nodes/CreateFreeNoteNode';
import { AppendFreeNoteNode } from './nodes/AppendFreeNoteNode';
import { EditFreeNoteCellNode } from './nodes/EditFreeNoteCellNode';
import { DeleteFreeNoteCellNode } from './nodes/DeleteFreeNoteCellNode';
import { ShowQueryRenderNode } from './nodes/ShowQueryRenderNode';
import type { GravityDockAPI } from '@gravitydock/types';

declare const gravityDock: GravityDockAPI;

const nodes = [
    new RunQueryNode(),
    new WatchTemplateNode(),
    new RenderQueryNode(),
    new UnpackRecordNode(),
    new BuildRecordNode(),
    new FromDataframeNode(),
    new CreateRecordNode(),
    new GetByIdNode(),
    new ReadFreeNoteNode(),
    new CreateFreeNoteNode(),
    new AppendFreeNoteNode(),
    new EditFreeNoteCellNode(),
    new DeleteFreeNoteCellNode(),
    new ShowQueryRenderNode()
];

const serializableNodes = nodes.map(n => ({
    typeId: n.typeId,
    displayName: n.displayName,
    description: n.description,
    category: n.category,
    nodeInterface: n.nodeInterface,
    visible: n.visible,
    inputs: n.inputs,
    outputs: n.outputs,
    properties: n.properties,
    dynamicInputs: n.dynamicInputs,
    dynamicOutputs: n.dynamicOutputs
}));

gravityDock.registerNodes(serializableNodes);

gravityDock.onEvaluateNode(async ({ typeId, inputs, properties }: any) => {
    const node = nodes.find(n => n.typeId === typeId);
    if (!node) {
        throw new Error(`Unknown node type: ${typeId}`);
    }
    return await node.evaluate(inputs, properties);
});
