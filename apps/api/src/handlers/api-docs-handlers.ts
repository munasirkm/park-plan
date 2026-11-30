import { readFile } from 'node:fs/promises';
import { withErrorHandling } from '../http/with-error-handling';
import { API_BASE_PATH, openApiDocument } from '../openapi/openapi-document';

export const apiDocsRoutes = {
  document: 'openapi.json',
  ui: 'docs',
  asset: 'docs/{file}',
};

const swaggerUiAssets = new Map([
  ['swagger-ui.css', 'text/css; charset=utf-8'],
  ['swagger-ui-bundle.js', 'text/javascript; charset=utf-8'],
]);

const assetUrl = (file: string) => `${API_BASE_PATH}/${apiDocsRoutes.ui}/${file}`;

const swaggerUiPage = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${openApiDocument.info.title}</title>
    <link rel="stylesheet" href="${assetUrl('swagger-ui.css')}" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="${assetUrl('swagger-ui-bundle.js')}"></script>
    <script>
      SwaggerUIBundle({ url: '${API_BASE_PATH}/${apiDocsRoutes.document}', dom_id: '#swagger-ui' });
    </script>
  </body>
</html>
`;

export const apiDocsHandlers = {
  openApiDocument: withErrorHandling(async () => ({ status: 200, jsonBody: openApiDocument })),

  swaggerUi: withErrorHandling(async () => ({
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
    body: swaggerUiPage,
  })),

  swaggerUiAsset: withErrorHandling(async (request) => {
    const file = request.params.file ?? '';
    const contentType = swaggerUiAssets.get(file);
    if (!contentType) {
      return { status: 404 };
    }
    return {
      status: 200,
      headers: { 'Content-Type': contentType },
      body: await readFile(require.resolve(`swagger-ui-dist/${file}`), 'utf8'),
    };
  }),
};
