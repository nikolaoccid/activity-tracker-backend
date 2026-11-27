/* Runs the Nest OpenAPI compiler plugin inside ts-jest, so DTO metadata (used by PartialType) matches `nest build`. */
/* eslint-disable @typescript-eslint/no-var-requires -- plain CommonJS helper loaded by ts-jest */
const transformer = require('@nestjs/swagger/plugin');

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

module.exports.name = 'nestjs-swagger-transformer';
module.exports.version = 1;
module.exports.factory = (compilerService) => transformer.before(OPTIONS, compilerService.program);
