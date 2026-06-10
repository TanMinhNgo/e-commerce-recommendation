import SwaggerParser from "@apidevtools/swagger-parser";
import { openApiDocument } from "../docs/openapi.js";

await SwaggerParser.validate(JSON.parse(JSON.stringify(openApiDocument)));
process.stdout.write("OpenAPI document is valid\n");
