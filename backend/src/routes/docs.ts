import { Router, static as expressStatic } from "express";
import { absolutePath } from "swagger-ui-dist";
import { openApiDocument } from "../docs/openapi.js";

const swaggerHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>E-Commerce Recommendation API</title>
    <link rel="stylesheet" href="/api-docs-assets/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/api-docs-assets/swagger-ui-bundle.js"></script>
    <script src="/api-docs-assets/swagger-ui-standalone-preset.js"></script>
    <script>
      window.onload = () => SwaggerUIBundle({
        url: "/api-docs.json",
        dom_id: "#swagger-ui",
        deepLinking: true,
        persistAuthorization: true,
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        layout: "StandaloneLayout"
      });
    </script>
  </body>
</html>`;

export const createDocsRouter = (): Router => {
  const router = Router();
  router.use("/api-docs-assets", expressStatic(absolutePath()));
  router.get("/api-docs.json", (_request, response) => response.json(openApiDocument));
  router.get("/api-docs", (_request, response) => response.type("html").send(swaggerHtml));
  return router;
};
