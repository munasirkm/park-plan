import { withErrorHandling } from '../../core/http/with-error-handling';
import { API_BASE_PATH, openApiDocument } from '../../core/openapi/openapi-document';
import { readSwaggerUiAsset } from './swagger-ui-assets';
import { createSwaggerUiPage } from './swagger-ui-page';

export const apiDocRoutes = {
  document: 'openapi.json',
  ui: 'docs',
  asset: 'docs/{file}',
};

const swaggerUiPage = createSwaggerUiPage({
  title: openApiDocument.info.title,
  assetsUrl: `${API_BASE_PATH}/${apiDocRoutes.ui}`,
  documentUrl: `${API_BASE_PATH}/${apiDocRoutes.document}`,
});

export const apiDocHandlers = {
  openApiDocument: withErrorHandling(async () => ({ status: 200, jsonBody: openApiDocument })),

  swaggerUi: withErrorHandling(async () => ({
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
    body: swaggerUiPage,
  })),

  swaggerUiAsset: withErrorHandling(async (request) => {
    const asset = await readSwaggerUiAsset(request.params.file ?? '');
    if (!asset) {
      return { status: 404 };
    }
    return { status: 200, headers: { 'Content-Type': asset.contentType }, body: asset.body };
  }),
};
