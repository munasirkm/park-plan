import { app } from '@azure/functions';
import { handlers } from '../handlers';
import { apiDocRoutes as routes } from '../handlers/api-doc-handler/api-doc-handlers';

const { apiDocs } = handlers;

app.http('openApiDocument', {
  methods: ['GET'],
  route: routes.document,
  authLevel: 'anonymous',
  handler: apiDocs.openApiDocument,
});

app.http('swaggerUi', {
  methods: ['GET'],
  route: routes.ui,
  authLevel: 'anonymous',
  handler: apiDocs.swaggerUi,
});

app.http('swaggerUiAsset', {
  methods: ['GET'],
  route: routes.asset,
  authLevel: 'anonymous',
  handler: apiDocs.swaggerUiAsset,
});
