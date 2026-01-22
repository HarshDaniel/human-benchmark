const request = require('supertest');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const { createTestDb, clearTestData } = require('./setup');

const { app, setDb } = require('../index');

// No longer need createTestApp function

describe('Authentication Endpoints', () => {
    let db;

    beforeAll(async () => {
        db = await createTestDb();
    });

    beforeEach(async () => {
        await clearTestData(db);
        setDb(db); // Inject the test database
    });

    afterAll(async () => {
        await db.close();
    });

    describe('POST /api/register', () => {
        it('should register a new user successfully', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    username: 'testuser',
                    email: 'test@example.com',
                    password: 'Password1!'
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('token');
            expect(response.body).toHaveProperty('username', 'testuser');
            expect(response.body).toHaveProperty('message', 'User registered successfully');
            expect(typeof response.body.token).toBe('string');

            // Verify user was created in database
            const user = await db.get('SELECT * FROM users WHERE username = ?', ['testuser']);
            expect(user).toBeDefined();
            expect(user.username).toBe('testuser');
            expect(user.email).toBe('test@example.com');
        });

        it('should return 400 when username already exists', async () => {
            // Create a user first
            const hashedPassword = await bcrypt.hash('Password1!', 10);
            await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['existinguser', 'existing@example.com', hashedPassword]);

            const response = await request(app)
                .post('/api/register')
                .send({
                    username: 'existinguser',
                    email: 'new@example.com',
                    password: 'Password2@'
                });

            expect(response.status).toBe(400);
            expect(response.body).toEqual({ error: 'Username already exists' });
        });

        it('should handle missing fields', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    username: 'testuser'
                    // Missing email and password
                });

            expect(response.status).toBe(400); // Now expects 400 due to validation
        });

        it('should prevent empty username', async () => {
            const response = await request(app)
                .post('/api/register')
                .send({
                    username: '',
                    email: 'test@example.com',
                    password: 'Password1!'
                });

            expect(response.status).toBe(400); // Now expects 400
        });
    });

    describe('POST /api/login', () => {
        beforeEach(async () => {
            // Create a test user before each login test
            const hashedPassword = await bcrypt.hash('password123', 10);
            await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['testuser', 'test@example.com', hashedPassword]);
        });

        it('should login successfully with correct credentials', async () => {
            const response = await request(app)
                .post('/api/login')
                .send({
                    username: 'testuser',
                    password: 'password123'
                });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('token');
            expect(response.body).toHaveProperty('username', 'testuser');
            expect(typeof response.body.token).toBe('string');
        });

        it('should return 401 with incorrect password', async () => {
            const response = await request(app)
                .post('/api/login')
                .send({
                    username: 'testuser',
                    password: 'wrongpassword'
                });

            expect(response.status).toBe(401);
            expect(response.body).toEqual({ error: 'Invalid username or password' });
        });

        it('should return 401 with non-existent username', async () => {
            const response = await request(app)
                .post('/api/login')
                .send({
                    username: 'nonexistent',
                    password: 'password123'
                });

            expect(response.status).toBe(401);
            expect(response.body).toEqual({ error: 'Invalid username or password' });
        });

        it('should handle missing credentials', async () => {
            const response = await request(app)
                .post('/api/login')
                .send({
                    username: 'testuser'
                    // Missing password
                });

            expect(response.status).toBe(400); // Expect 400 due to validation
            expect(response.body).toHaveProperty('errors');
        });

        it('should handle empty credentials', async () => {
            const response = await request(app)
                .post('/api/login')
                .send({
                    username: '',
                    password: ''
                });

            expect(response.status).toBe(400); // Expect 400 due to validation
        });
    });
});
