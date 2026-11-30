import { readFile } from 'node:fs/promises';

const CONTENT_TYPES = new Map([
  ['swagger-ui.css', 'text/css; charset=utf-8'],
  ['swagger-ui-bundle.js', 'text/javascript; charset=utf-8'],
]);

export async function readSwaggerUiAsset(file: string) {
  const contentType = CONTENT_TYPES.get(file);
  if (!contentType) {
    return undefined;
  }
  const body = await readFile(require.resolve(`swagger-ui-dist/${file}`), 'utf8');
  return { contentType, body };
}
