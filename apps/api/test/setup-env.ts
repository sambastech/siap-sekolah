import { loadTestEnv } from './test-env.js';

const testUrl = loadTestEnv();
process.env.DATABASE_URL = testUrl;
process.env.NODE_ENV = 'test';
process.env.GEOIP_DB_PATH = 'storage/geoip/none-in-tests.mmdb';
