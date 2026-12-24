// Runs before test modules are imported. Ensures e2e tests never use real
// webhook signing secrets (dotenv does not override existing process.env keys).
process.env.POLAR_WEBHOOK_SECRET = '';
process.env.NODE_ENV = 'test';
