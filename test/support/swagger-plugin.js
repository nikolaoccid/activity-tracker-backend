/* Runs the Nest OpenAPI compiler plugin inside ts-jest, so DTO metadata (used by PartialType) matches `nest build`. */
const transformer = require('@nestjs/swagger/plugin');

module.exports.name = 'nestjs-swagger-transformer';
module.exports.version = 1;
module.exports.factory = (compilerService) => transformer.before({}, compilerService.program);
