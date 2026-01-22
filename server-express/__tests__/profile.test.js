const request = require('supertest');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const { createTestDb, clearTestData, generateTestToken } = require('./setup');

const { app, setDb } = require('../index');

// No longer need createTestApp function

describe('Profile Endpoints', () => {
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

    describe('GET /api/user/:username', () => {
        it('should get user profile successfully', async () => {
            // Create a test user with hashed password
            const hashedPassword = await bcrypt.hash('password123', 10);
            const result = await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['testuser', 'test@example.com', hashedPassword]);

            const token = generateTestToken('testuser', result.lastID);

            const response = await request(app)
                .get('/api/user/testuser')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('username', 'testuser');
            expect(response.body).toHaveProperty('email', 'test@example.com');
            expect(response.body).toHaveProperty('created_at');
            expect(response.body).not.toHaveProperty('password'); // Password should not be returned
        });

        it('should return 404 for non-existent user', async () => {
            const token = generateTestToken('nonexistent', 999);
            const response = await request(app)
                .get('/api/user/nonexistent')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: 'User not found' });
        });

        it('should handle null email gracefully', async () => {
            const hashedPassword = await bcrypt.hash('password123', 10);
            const result = await db.run('INSERT INTO users (username, password) VALUES (?, ?)',
                ['testusernomail', hashedPassword]);

            const token = generateTestToken('testusernomail', result.lastID);

            const response = await request(app)
                .get('/api/user/testusernomail')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.email).toBeNull();
        });

        it('should return 401 without token', async () => {
            const response = await request(app)
                .get('/api/user/testuser');

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 403 when accessing another user\'s profile', async () => {
            // Create two users
            const hashedPassword = await bcrypt.hash('password123', 10);
            await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['user1', 'user1@example.com', hashedPassword]);
            const result2 = await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['user2', 'user2@example.com', hashedPassword]);

            // Try to access user2's profile with user1's token
            const token = generateTestToken('user1', 1);
            const response = await request(app)
                .get('/api/user/user2')
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(403);
            expect(response.body).toEqual({ error: 'Access denied' });
        });
    });

    describe('PUT /api/user/:username', () => {
        let token;
        beforeEach(async () => {
            const hashedPassword = await bcrypt.hash('password123', 10);
            const result = await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['testuser', 'old@example.com', hashedPassword]);
            token = generateTestToken('testuser', result.lastID);
        });

        it('should update user email successfully', async () => {
            const response = await request(app)
                .put('/api/user/testuser')
                .set('Authorization', `Bearer ${token}`)
                .send({ email: 'new@example.com' });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({ message: 'Profile updated successfully' });

            // Verify email was updated
            const user = await db.get('SELECT email FROM users WHERE username = ?', ['testuser']);
            expect(user.email).toBe('new@example.com');
        });

        it('should handle empty email', async () => {
            const response = await request(app)
                .put('/api/user/testuser')
                .set('Authorization', `Bearer ${token}`)
                .send({ email: '' });

            expect(response.status).toBe(400); // Expect 400 due to validation
        });

        it('should return 401 without token', async () => {
            const response = await request(app)
                .put('/api/user/testuser')
                .send({ email: 'new@example.com' });

            expect(response.status).toBe(401);
        });
    });

    describe('PUT /api/user/:username/password', () => {
        const originalPassword = 'password123';
        const newPassword = 'NewPassword456!';
        let hashedPassword;
        let token;

        beforeEach(async () => {
            hashedPassword = await bcrypt.hash(originalPassword, 10);
            const result = await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['testuser', 'test@example.com', hashedPassword]);
            token = generateTestToken('testuser', result.lastID);
        });

        it('should update password successfully with correct current password', async () => {
            const response = await request(app)
                .put('/api/user/testuser/password')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    currentPassword: originalPassword,
                    newPassword: newPassword
                });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({ message: 'Password updated successfully' });

            // Verify new password works
            const user = await db.get('SELECT password FROM users WHERE username = ?', ['testuser']);
            const isNewPasswordValid = await bcrypt.compare(newPassword, user.password);
            expect(isNewPasswordValid).toBe(true);

            // Verify old password no longer works
            const isOldPasswordValid = await bcrypt.compare(originalPassword, user.password);
            expect(isOldPasswordValid).toBe(false);
        });

        it('should return 401 with incorrect current password', async () => {
            const response = await request(app)
                .put('/api/user/testuser/password')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    currentPassword: 'wrongpassword',
                    newPassword: newPassword
                });

            expect(response.status).toBe(401);
            expect(response.body).toEqual({ error: 'Current password is incorrect' });

            // Verify password was not changed
            const user = await db.get('SELECT password FROM users WHERE username = ?', ['testuser']);
            const isPasswordUnchanged = await bcrypt.compare(originalPassword, user.password);
            expect(isPasswordUnchanged).toBe(true);
        });

        it('should return 404 for non-existent user', async () => {
            const nonExistentToken = generateTestToken('nonexistent', 999);
            const response = await request(app)
                .put('/api/user/nonexistent/password')
                .set('Authorization', `Bearer ${nonExistentToken}`)
                .send({
                    currentPassword: originalPassword,
                    newPassword: newPassword
                });

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: 'User not found' });
        });

        it('should handle missing currentPassword field', async () => {
            const response = await request(app)
                .put('/api/user/testuser/password')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    newPassword: newPassword
                });

            expect(response.status).toBe(400); // Expect 400 due to validation
        });

        it('should handle missing newPassword field', async () => {
            const response = await request(app)
                .put('/api/user/testuser/password')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    currentPassword: originalPassword
                });

            expect(response.status).toBe(400); // Expect 400 due to validation
        });
    });

    describe('DELETE /api/user/:username', () => {
        const password = 'Password123!';
        let hashedPassword;
        let token;

        beforeEach(async () => {
            hashedPassword = await bcrypt.hash(password, 10);
            const result = await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['testuser', 'test@example.com', hashedPassword]);
            token = generateTestToken('testuser', result.lastID);

            // Add some scores for the user
            await db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)',
                ['score1', 'testuser', 'memory', 100, Date.now()]);
            await db.run('INSERT INTO scores (id, username, gameId, score, timestamp) VALUES (?, ?, ?, ?, ?)',
                ['score2', 'testuser', 'reaction', 250, Date.now()]);
        });

        it('should delete account with correct password', async () => {
            const response = await request(app)
                .delete('/api/user/testuser')
                .set('Authorization', `Bearer ${token}`)
                .send({ password });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({ message: 'Account deleted successfully' });

            // Verify user was deleted
            const user = await db.get('SELECT * FROM users WHERE username = ?', ['testuser']);
            expect(user).toBeUndefined();

            // Verify scores were deleted
            const scores = await db.all('SELECT * FROM scores WHERE username = ?', ['testuser']);
            expect(scores.length).toBe(0);
        });

        it('should return 401 with incorrect password', async () => {
            const response = await request(app)
                .delete('/api/user/testuser')
                .set('Authorization', `Bearer ${token}`)
                .send({ password: 'wrongpassword' });

            expect(response.status).toBe(401);
            expect(response.body).toEqual({ error: 'Incorrect password' });

            // Verify user still exists
            const user = await db.get('SELECT * FROM users WHERE username = ?', ['testuser']);
            expect(user).toBeDefined();
        });

        it('should return 404 for non-existent user', async () => {
            const nonExistentToken = generateTestToken('nonexistent', 999);
            const response = await request(app)
                .delete('/api/user/nonexistent')
                .set('Authorization', `Bearer ${nonExistentToken}`)
                .send({ password });

            expect(response.status).toBe(404);
            expect(response.body).toEqual({ error: 'User not found' });
        });

        it('should return 400 for missing password', async () => {
            const response = await request(app)
                .delete('/api/user/testuser')
                .set('Authorization', `Bearer ${token}`)
                .send({});

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('errors');
        });

        it('should return 403 when deleting another user', async () => {
            // Create another user
            const otherHash = await bcrypt.hash('password', 10);
            await db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
                ['otheruser', 'other@example.com', otherHash]);

            const response = await request(app)
                .delete('/api/user/otheruser')
                .set('Authorization', `Bearer ${token}`)
                .send({ password });

            expect(response.status).toBe(403);
            expect(response.body).toEqual({ error: 'Access denied' });
        });
    });
});
