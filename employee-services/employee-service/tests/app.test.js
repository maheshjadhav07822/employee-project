process.env.JWT_SECRET = 'test-secret';
const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../src/app');
const pool = { query: jest.fn().mockResolvedValue([[]]), execute: jest.fn().mockResolvedValue([[]]) };
const token = jwt.sign({ sub: '1' }, 'test-secret');

test('employees need a token', () => request(createApp(pool)).get('/api/employees').expect(401));
test('lists with a token', () =>
  request(createApp(pool)).get('/api/employees').set('Authorization', `Bearer ${token}`).expect(200));
