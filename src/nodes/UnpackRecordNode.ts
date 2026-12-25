import { BaseNode } from '@gravitydock/types';
import type { InputDefinition, OutputDefinition, PropertyDefinition, OutputPinsValue, GravityDockAPI } from '@gravitydock/types';
import { QueryCategory } from '../categories';

declare const gravityDock: GravityDockAPI;

function inferFieldType(val: any): string {
    if (val && typeof val === 'object') {
        if ('unit' in val) return 'core:quantity';
        if ('currency' in val) return 'core:currency';
        if ('lat' in val && 'lng' in val) return 'core:location';
        if ('path' in val) return 'core:path';
    }
    if (typeof val === 'number') return 'core:number';
    if (typeof val === 'boolean') return 'core:boolean';
    if (typeof val === 'string') return 'core:string';
    return 'core:any';
}

function inferSchemaKindType(kind?: string): string {
    switch (kind) {
        case 'number':
        case 'rating':
        case 'slider':
            return 'core:number';
        case 'boolean':
        case 'checkbox':
            return 'core:boolean';
        case 'quantity':
            return 'core:quantity';
        case 'currency':
            return 'core:currency';
        case 'location':
            return 'core:location';
        case 'file':
        case 'image':
        case 'attachment':
            return 'core:path';
        case 'text':
        case 'string':
        case 'select':
        case 'date':
        case 'url':
        case 'email':
            return 'core:string';
        default:
            return 'core:any';
    }
}

function extractRecordFields(item: any): Record<string, any> {
    if (!item || typeof item !== 'object') return {};
    if (item.fields && typeof item.fields === 'object') return item.fields;
    if (typeof item.fields_json === 'string') {
        try {
            return JSON.parse(item.fields_json || '{}');
        } catch {
            return {};
        }
    }
    if (!item.type_id && !item.fields_json) return item;
    return {};
}

export class UnpackRecordNode extends BaseNode {
    readonly typeId = 'query-unpack-record';
    readonly displayName = 'Unpack Record';
    readonly description = 'Unpacks one or more typed records into dynamic output pins for metadata and template fields.';
    readonly category = QueryCategory;
    readonly visible = true;

    readonly inputs: InputDefinition[] = [
        { name: 'Record', acceptsType: 'core:typed-record' }
    ];

    readonly outputs: OutputDefinition[] = [];

    readonly properties: PropertyDefinition[] = [
        {
            name: 'fields',
            label: 'Fields',
            type: 'output-pins',
            defaultValue: {
                mode: 'auto',
                pins: [
                    { name: 'id', label: 'ID', outputType: 'core:string' },
                    { name: 'title', label: 'Title', outputType: 'core:string' },
                    { name: 'created_at', label: 'Created At', outputType: 'core:number' },
                    { name: 'updated_at', label: 'Updated At', outputType: 'core:number' }
                ]
            } as OutputPinsValue,
            maxAutoOutputs: 50
        },
        {
            name: 'selectColumns',
            label: 'Select columns',
            type: 'string' as const,
            defaultValue: '',
            description: 'Optional comma-separated filter of columns to include (defaults to all when empty)'
        }
    ];

    async evaluate(inputs: Record<string, any>, properties: Record<string, any>): Promise<Record<string, any>> {
        const raw = inputs['Record'];
        if (!raw) return {};

        const templateNameOrId = raw.type_id || (Array.isArray(raw) ? raw[0]?.type_id : null);
        let schemaFields: Array<{ key: string; label?: string; kind?: string }> = [];

        if (templateNameOrId && typeof gravityDock !== 'undefined' && gravityDock.query?.getTemplate) {
            try {
                const template = await gravityDock.query.getTemplate(templateNameOrId);
                if (template && template.schema_json) {
                    const parsed = typeof template.schema_json === 'string' ? JSON.parse(template.schema_json) : template.schema_json;
                    if (Array.isArray(parsed)) {
                        schemaFields = parsed;
                    }
                }
            } catch {
            }
        }

        const schemaByKey = new Map<string, { key: string; label?: string; kind?: string }>();
        for (const f of schemaFields) {
            if (f && f.key && f.kind !== 'header') {
                schemaByKey.set(f.key, f);
            }
        }

        const selectColsRaw = (properties['selectColumns'] || properties['columns'] || '') as string;
        const selectedCols = selectColsRaw.split(',').map(s => s.trim()).filter(Boolean);
        const isFiltering = selectedCols.length > 0;

        const baseMeta: OutputDefinition[] = [
            { name: 'id', label: 'ID', outputType: 'core:string' },
            { name: 'title', label: 'Title', outputType: 'core:string' },
            { name: 'created_at', label: 'Created At', outputType: 'core:number' },
            { name: 'updated_at', label: 'Updated At', outputType: 'core:number' }
        ];

        const buildDiscovered = (keys: Set<string>, sampleFields: Record<string, any>): OutputDefinition[] => {
            const out: OutputDefinition[] = [...baseMeta];
            const seen = new Set(baseMeta.map(m => m.name));
            for (const k of keys) {
                if (seen.has(k)) continue;
                seen.add(k);
                const sf = schemaByKey.get(k);
                const val = sampleFields[k];
                const outputType = val !== undefined && val !== null
                    ? inferFieldType(val)
                    : inferSchemaKindType(sf?.kind);
                out.push({
                    name: k,
                    label: sf?.label || k,
                    outputType
                });
            }
            return out;
        };

        const resolveKeysToInclude = (allKeys: Set<string>): string[] => {
            if (!isFiltering) return Array.from(allKeys);
            const matched: string[] = [];
            for (const s of selectedCols) {
                const sLower = s.toLowerCase();
                const found = Array.from(allKeys).find(k => {
                    const sf = schemaByKey.get(k);
                    const label = sf?.label || (k === 'id' ? 'ID' : k === 'title' ? 'Title' : k === 'created_at' ? 'Created At' : k === 'updated_at' ? 'Updated At' : k);
                    return k.toLowerCase() === sLower || label.toLowerCase() === sLower;
                });
                if (found && !matched.includes(found)) {
                    matched.push(found);
                }
            }
            return matched;
        };

        if (Array.isArray(raw)) {
            const allKeys = new Set<string>(['id', 'title', 'created_at', 'updated_at', ...schemaByKey.keys()]);
            const sampleFields: Record<string, any> = {};
            for (const item of raw) {
                const itemFields = extractRecordFields(item);
                for (const [k, v] of Object.entries(itemFields)) {
                    allKeys.add(k);
                    if (!(k in sampleFields) && v !== null && v !== undefined) {
                        sampleFields[k] = v;
                    }
                }
            }

            const keysToInclude = resolveKeysToInclude(allKeys);
            const result: Record<string, any> = {};
            for (const k of keysToInclude) {
                result[k] = [];
            }

            for (const item of raw) {
                const itemFields = extractRecordFields(item);
                if (result['id']) result['id'].push(item?.id ?? '');
                if (result['title']) result['title'].push(item?.title ?? '');
                if (result['created_at']) result['created_at'].push(item?.created_at ?? 0);
                if (result['updated_at']) result['updated_at'].push(item?.updated_at ?? 0);
                for (const k of keysToInclude) {
                    if (k === 'id' || k === 'title' || k === 'created_at' || k === 'updated_at') continue;
                    result[k].push(itemFields[k] ?? null);
                }
            }

            result._discoveredOutputs = buildDiscovered(allKeys, sampleFields);
            return result;
        }

        const fields = extractRecordFields(raw);
        const allKeys = new Set<string>(['id', 'title', 'created_at', 'updated_at', ...schemaByKey.keys(), ...Object.keys(fields)]);
        const keysToInclude = resolveKeysToInclude(allKeys);

        const result: Record<string, any> = {};
        for (const k of keysToInclude) {
            if (k === 'id') result['id'] = raw?.id ?? '';
            else if (k === 'title') result['title'] = raw?.title ?? '';
            else if (k === 'created_at') result['created_at'] = raw?.created_at ?? 0;
            else if (k === 'updated_at') result['updated_at'] = raw?.updated_at ?? 0;
            else result[k] = fields[k] ?? null;
        }

        result._discoveredOutputs = buildDiscovered(allKeys, fields);
        return result;
    }
}
