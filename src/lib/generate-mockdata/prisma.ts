import { createId } from '@paralleldrive/cuid2';
import { type Schema, JSONSchemaFaker as jsf } from 'json-schema-faker';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export async function generateStructuredPrismaMockData(
  jsonSchema: JSONSchema,
  scalarJsonSchema: JSONSchema,
) {
  const mockData: Record<string, Record<string, any>[]> = {};

  const counters: Record<string, number> = {};
  const nextId = (model: string) => {
    if (!counters[model]) counters[model] = 1;
    else counters[model]++;
    return counters[model];
  };

  // Step 1: Generate scalar mock data
  for (const [modelName, modelDef] of Object.entries(scalarJsonSchema.definitions)) {
    const arraySchema: Schema = {
      type: 'array',
      minItems: 5,
      maxItems: 10,
      items: { $ref: `#/definitions/${modelName}` },
      definitions: scalarJsonSchema.definitions,
    };

    let records: Record<string, unknown>[] = await jsf.generate(arraySchema as Schema);

    // 🔹 Apply auto-increment if defined
    for (const [fieldName, fieldDef] of Object.entries(modelDef.properties)) {
      const field = fieldDef as JSONSchemaProperty;
      if (field['x-autoIncrement'])
        records = records.map(r => ({ ...r, [fieldName]: nextId(modelName) }));

      if (field['x-uuid']) records = records.map(r => ({ ...r, [fieldName]: uuidv4() }));

      if (field['x-cuid']) records = records.map(r => ({ ...r, [fieldName]: createId() }));

      if (field['x-objectid'])
        records = records.map(r => ({ ...r, [fieldName]: new mongoose.Types.ObjectId() }));
    }

    mockData[modelName] = records;
  }

  // Step 2: Build relation mapping (find all relations in the schema)
  const relationMap: Record<
    string,
    Array<{
      fromModel: string;
      fromField: string;
      toModel: string;
      toField: string | null;
      fields: string[] | null;
      references: string[];
      relationType: '1:1' | '1:N';
    }>
  > = {};

  for (const [modelName, modelDef] of Object.entries(jsonSchema.definitions)) {
    for (const [fieldName, fieldDef] of Object.entries(modelDef.properties)) {
      const refModel = (fieldDef as any)['x-ref'];
      if (!refModel) continue;

      const relationType = (fieldDef as any)['x-relation'];
      const fields = (fieldDef as any)['x-fields'];
      const references = (fieldDef as any)['x-references'];

      if (!relationMap[modelName]) relationMap[modelName] = [];

      relationMap[modelName].push({
        fromModel: modelName,
        fromField: fieldName,
        toModel: refModel,
        toField: null, // Will find later
        fields: fields || null,
        references: references || ['id'],
        relationType: relationType || '1:1',
      });
    }
  }

  // Step 3: Forward linking - set foreign keys only
  for (const [modelName, relations] of Object.entries(relationMap)) {
    const records = mockData[modelName];
    if (!records) continue;

    for (const relation of relations) {
      if (!relation.fields) continue;

      const targetRecords = mockData[relation.toModel];
      if (!targetRecords?.length) continue;

      const usedTargets = new Set<any>();

      records.forEach(record => {
        let randomTarget;

        if (relation.relationType === '1:1') {
          const availableTargets = targetRecords.filter(t => !usedTargets.has(t.id));
          randomTarget =
            availableTargets.length > 0
              ? availableTargets[Math.floor(Math.random() * availableTargets.length)]
              : targetRecords[Math.floor(Math.random() * targetRecords.length)];
          usedTargets.add(randomTarget.id);
        } else {
          randomTarget = targetRecords[Math.floor(Math.random() * targetRecords.length)];
        }

        // ✅ Only set foreign key(s)
        (relation.fields as string[]).forEach((fieldKey: string, idx: number) => {
          const refKey = relation.references[idx];
          record[fieldKey] = randomTarget[refKey];
        });

        // Remove full object to avoid Prisma errors
        delete record[relation.fromField];
      });
    }
  }

  // // Step 4: Reverse linking - Populate inverse relations
  // for (const [modelName, relations] of Object.entries(relationMap)) {
  //   const records = mockData[modelName];
  //   if (!records) continue;

  //   for (const relation of relations) {
  //     if (!relation.fields) continue; // Only process relations with fields

  //     const targetRecords = mockData[relation.toModel];
  //     if (!targetRecords?.length) continue;

  //     // Find the inverse relation in target model
  //     const inverseRelations =
  //       relationMap[relation.toModel]?.filter(r => r.toModel === modelName && !r.fields) || [];

  //     for (const inverseRelation of inverseRelations) {
  //       records.forEach(record => {
  //         const foreignKeyValue = record[relation.fields![0]];
  //         const targetRecord = targetRecords.find(
  //           t => t[relation.references[0]] === foreignKeyValue,
  //         );

  //         if (targetRecord) {
  //           if (inverseRelation.relationType === '1:1') {
  //             targetRecord[inverseRelation.fromField] = shallowCopyWithoutRelations(record);
  //           } else if (inverseRelation.relationType === '1:N') {
  //             if (!targetRecord[inverseRelation.fromField]) {
  //               targetRecord[inverseRelation.fromField] = [];
  //             }
  //             targetRecord[inverseRelation.fromField].push(shallowCopyWithoutRelations(record));
  //           }
  //         }
  //       });
  //     }
  //   }
  // }
  return mockData;
}

function shallowCopyWithoutRelations(record: Record<string, unknown>) {
  if (!record || typeof record !== 'object') return record;

  const copy: Record<string, unknown> = {};

  for (const key in record) {
    const value = record[key];

    if (Array.isArray(value)) {
      // Skip relation arrays
      if (value.length > 0 && typeof value[0] === 'object' && value[0] !== null) continue;

      copy[key] = [...value];
    } else if (typeof value === 'object' && value !== null) {
      // Skip relation objects
      if ('id' in value) continue;

      copy[key] = { ...value };
    } else copy[key] = value;
  }

  return copy;
}
