/** Architecture rules, enforced by `npm run deps:check` (CI). */
const MODULE = '^src/([^/]+)/';

module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'Cycles mean two modules are really one, or the boundary is in the wrong place. ' +
        'Entity files are exempt: bidirectional ORM relations point at each other by nature and resolve lazily.',
      from: { pathNot: '^src/[^/]+/entities/' },
      to: { circular: true },
    },
    {
      name: 'common-knows-no-domain',
      severity: 'error',
      comment: 'common/ is general-purpose infrastructure; it must not import any domain module.',
      from: { path: '^src/common/' },
      to: { path: '^src/', pathNot: ['^src/common/'] },
    },
    {
      name: 'no-cross-module-internals',
      severity: 'error',
      comment:
        'A module may use another module through its public surface only: the exported service (and its module), ' +
        'response DTOs, the enums in domain/ and the entity classes that TypeORM relations need. ' +
        'Controllers, other services, repositories and request DTOs stay private.',
      from: { path: MODULE },
      to: {
        path: '^src/([^/]+)/',
        pathNot: [
          '^src/common/',
          '^src/(migrations|main|app\\.module|app\\.setup|data-source|express\\.d)',
          '^src/$1/', // its own module
          '^src/[^/]+/[^/]+\\.module\\.ts$',
          '^src/[^/]+/[^/]+\\.service\\.ts$',
          '^src/[^/]+/entities/',
          '^src/[^/]+/domain/',
          '^src/[^/]+/decorators/',
          '^src/[^/]+/dto/[^/]+\\.response\\.ts$',
        ],
      },
    },
    {
      name: 'not-to-spec',
      severity: 'error',
      from: {},
      to: { path: '\\.spec\\.ts$' },
    },
    {
      name: 'not-to-dev-dependency',
      severity: 'error',
      comment: 'Application code must only use runtime dependencies.',
      from: { path: '^src/', pathNot: '\\.spec\\.ts$' },
      // express is only used for its types and is installed by @nestjs/platform-express
      to: { dependencyTypes: ['npm-dev'], pathNot: '^node_modules/(@types/)?express/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    exclude: { path: '\\.spec\\.ts$|^src/migrations/' },
  },
};
