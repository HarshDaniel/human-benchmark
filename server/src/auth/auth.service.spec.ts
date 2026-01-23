import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

// Mock bcryptjs
jest.mock('bcryptjs', () => ({
    compare: jest.fn(),
    hash: jest.fn(),
}));

describe('AuthService', () => {
    let service: AuthService;
    let usersService: any;
    let jwtService: any;

    beforeEach(async () => {
        usersService = {
            findOne: jest.fn(),
            create: jest.fn(),
        };
        jwtService = {
            sign: jest.fn(),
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
            (bcrypt.compare as jest.Mock).mockResolvedValue(true);

            const result = await service.validateUser('test', 'password');
            expect(result).toEqual({ username: 'test', id: 1 });
        });

        it('should return null if password does not match', async () => {
            const user = { username: 'test', password: 'hashedPassword', id: 1 };
            usersService.findOne.mockResolvedValue(user);
            (bcrypt.compare as jest.Mock).mockResolvedValue(false);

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
            (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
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
