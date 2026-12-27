// the server modules validate their environment when imported; these checks never open a database, so fixed dummy values are enough (imported FIRST, before any server module)
const e = process.env
e['DATABASE_URL'] ??= 'postgres://scenario:scenario@localhost:5432/scenario'; e['AUTH_SECRET'] ??= 'scenario-suite-secret-not-used-0123456789'
e['API_URL'] ??= 'http://localhost:4000'; e['WEB_URL'] ??= 'http://localhost:3100'; e['EDITOR_URL'] ??= 'http://localhost:3001'; e['AI_PROVIDER'] = 'mock'
