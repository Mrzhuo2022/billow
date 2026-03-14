import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { beforeAll, describe, expect, test } from 'vitest';
import { parse } from 'yaml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const projectRoot = path.resolve(__dirname, '../../../..');
const openapiPath = path.join(
  projectRoot,
  'packages',
  'contracts',
  'generated',
  'openapi.yaml',
);
const hasOpenApiContract = existsSync(openapiPath);

describe('OpenAPI contract', () => {
  beforeAll(async () => {
    if (!hasOpenApiContract) {
      return;
    }

    // Ensure the OpenAPI contract exists and is parsable before running the suite
    const contents = await readFile(openapiPath, 'utf-8');
    const document = parse(contents);

    expect(document).toBeDefined();
    expect(document.openapi).toMatch(/^3\.*/);
  });

  const contractTest = hasOpenApiContract ? test : test.skip;

  contractTest('declares the expected paths & operations for contract-first coverage', async () => {
    const contents = await readFile(openapiPath, 'utf-8');
    const document = parse(contents);
    const expectedOperations: Record<string, string[]> = {
      '/auth/session': ['post', 'delete'],
      '/subscriptions': ['get', 'post'],
      '/subscriptions/{id}': ['get', 'patch', 'delete'],
      '/reminder-rules': ['get', 'post'],
      '/reminder-rules/{id}': ['patch', 'delete'],
      '/reminders/preview': ['post'],
      '/analytics/summary': ['get'],
      '/exports/subscriptions': ['post'],
      '/exports/subscriptions/{jobId}': ['get'],
    };

    const actualPaths = Object.keys(document.paths ?? {});
    expect(new Set(actualPaths)).toEqual(new Set(Object.keys(expectedOperations)));

    actualPaths.forEach((pathKey) => {
      const pathItemObject = document.paths[pathKey] ?? {};
      const methods = Object.keys(pathItemObject).filter((key) =>
        ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'].includes(key),
      );

      expect(new Set(methods)).toEqual(new Set(expectedOperations[pathKey] ?? []));

      methods.forEach((methodKey) => {
        const operationObject = pathItemObject[methodKey];
        expect(operationObject.summary, `${pathKey} ${methodKey} missing summary`).toBeTruthy();
        expect(operationObject.operationId, `${pathKey} ${methodKey} missing operationId`).toBeTruthy();

        const responses = operationObject.responses ?? {};
        const has2xxResponse = Object.keys(responses).some((statusCode) => statusCode.startsWith('2'));
        expect(has2xxResponse, `${pathKey} ${methodKey} missing success response`).toBe(true);
      });
    });
  });
});
