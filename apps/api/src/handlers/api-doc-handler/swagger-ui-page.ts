interface SwaggerUiPageOptions {
  title: string;
  assetsUrl: string;
  documentUrl: string;
}

export const createSwaggerUiPage = ({
  title,
  assetsUrl,
  documentUrl,
}: SwaggerUiPageOptions) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <link rel="stylesheet" href="${assetsUrl}/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="${assetsUrl}/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({ url: '${documentUrl}', dom_id: '#swagger-ui' });
    </script>
  </body>
</html>
`;
