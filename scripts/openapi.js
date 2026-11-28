/* eslint-disable @typescript-eslint/no-var-requires -- plain CommonJS bootstrap script */
/* Writes docs/openapi.json. Run with `npm run openapi`.
 * Registers ts-node with the same OpenAPI compiler plugin `nest build` uses, so DTO properties are documented. */
const { register } = require('ts-node');
const swaggerPlugin = require('@nestjs/swagger/plugin');

/** Keep in sync with the plugin options in nest-cli.json. */
const OPTIONS = {
  dtoFileNameSuffix: [
    '.dto.ts',
    '.entity.ts',
    '.response.ts',
    '.query.ts',
    'keyset.ts',
    'page-query.ts',
  ],
};

register({
  files: true, // picks up src/express.d.ts
  transformers: (program) => ({ before: [swaggerPlugin.before(OPTIONS, program)] }),
});
require('./openapi.ts');
