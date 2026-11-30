import { app } from '@azure/functions';
import {
  apiDocsHandlers as handlers,
  apiDocsRoutes as routes,
} from '../handlers/api-docs-handlers';

app.http('openApiDocument', {
  methods: ['GET'],
  route: routes.document,
  authLevel: 'anonymous',
  handler: handlers.openApiDocument,
});

app.http('swaggerUi', {
  methods: ['GET'],
  route: routes.ui,
  authLevel: 'anonymous',
  handler: handlers.swaggerUi,
});

app.http('swaggerUiAsset', {
  methods: ['GET'],
  route: routes.asset,
  authLevel: 'anonymous',
  handler: handlers.swaggerUiAsset,
});
