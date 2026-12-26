process.env.JWT_SECRET = 'test-secret';
const request = require('supertest');
const createApp = require('../src/app');
const pool = { query: jest.fn().mockResolvedValue([[]]), execute: jest.fn().mockResolvedValue([[]]) };

test('health is ok', () => request(createApp(pool)).get('/health').expect(200));
test('wrong login is rejected', () =>
  request(createApp(pool)).post('/api/auth/login').send({ username: 'x', password: 'y' }).expect(401));
