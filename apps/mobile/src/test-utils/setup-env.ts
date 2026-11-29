import { jest } from '@jest/globals';

jest.mock('@/config/env', () => ({ env: { apiUrl: 'http://api.test/api' } }));
