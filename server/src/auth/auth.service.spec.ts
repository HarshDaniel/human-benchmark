import { describe, it, expect, beforeEach, mock } from 'bun:test';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';

// Mock bcryptjs module
mock.module('bcryptjs', () => ({
    compare: mock(),
    hash: mock(),
}));

describe('AuthService', () => {
    let service: AuthService;
    let usersService: any;
    let jwtService: any;

    beforeEach(async () => {
        usersService = {
            findOne: mock(),
            create: mock(),
        };
        jwtService = {
            sign: mock(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AuthService,
                {
                    provide: UsersService,
                    useValue: usersService,
                },
                {
                    provide: JwtService,
                    useValue: jwtService,
                },
            ],
        }).compile();

        service = module.get<AuthService>(AuthService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('validateUser', () => {
        it('should return user data if validation is successful', async () => {
            const user = { username: 'test', password: 'hashedPassword', id: 1 };
            usersService.findOne.mockResolvedValue(user);

            const bcrypt = await import('bcryptjs');
            (bcrypt.compare as any).mockResolvedValue(true);

            const result = await service.validateUser('test', 'password');
            expect(result).toEqual({ username: 'test', id: 1 });
        });

        it('should return null if password does not match', async () => {
            const user = { username: 'test', password: 'hashedPassword', id: 1 };
            usersService.findOne.mockResolvedValue(user);

            const bcrypt = await import('bcryptjs');
            (bcrypt.compare as any).mockResolvedValue(false);

            const result = await service.validateUser('test', 'wrongpassword');
            expect(result).toBeNull();
        });

        it('should return null if user not found', async () => {
            usersService.findOne.mockResolvedValue(null);

            const result = await service.validateUser('notfound', 'password');
            expect(result).toBeNull();
        });
    });

    describe('login', () => {
        it('should return access token', async () => {
            const user = { username: 'test', id: 1, isAdmin: false };
            jwtService.sign.mockReturnValue('token');

            const result = await service.login(user);
            expect(result).toEqual({
                token: 'token',
                username: 'test',
                message: 'Logged in successfully',
            });
            expect(jwtService.sign).toHaveBeenCalledWith({ username: 'test', sub: 1, isAdmin: false });
        });
    });

    describe('register', () => {
        it('should register and return token', async () => {
            const newUser = { username: 'test', id: 1, isAdmin: false };
            usersService.create.mockResolvedValue(newUser);

            const bcrypt = await import('bcryptjs');
            (bcrypt.hash as any).mockResolvedValue('hashedPassword');
            jwtService.sign.mockReturnValue('token');

            const result = await service.register('test', 'test@example.com', 'password');
            expect(result).toEqual({
                token: 'token',
                username: 'test',
                message: 'User registered successfully',
            });
            expect(usersService.create).toHaveBeenCalled();
            expect(jwtService.sign).toHaveBeenCalled();
        });
    });
});
