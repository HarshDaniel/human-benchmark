import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './user.entity';
import { DataSource } from 'typeorm';

describe('UsersService', () => {
    let service: UsersService;
    let mockRepository: any;
    let mockDataSource: any;

    beforeEach(async () => {
        mockRepository = {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            update: jest.fn(),
        };

        mockDataSource = {
            createQueryRunner: jest.fn().mockReturnValue({
                connect: jest.fn(),
                startTransaction: jest.fn(),
                commitTransaction: jest.fn(),
                rollbackTransaction: jest.fn(),
                release: jest.fn(),
                manager: {
                    delete: jest.fn(),
                },
            }),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                UsersService,
                {
                    provide: getRepositoryToken(User),
                    useValue: mockRepository,
                },
                {
                    provide: DataSource,
                    useValue: mockDataSource,
                },
            ],
        }).compile();

        service = module.get<UsersService>(UsersService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    it('should find a user by username', async () => {
        const user = { username: 'test', password: 'password' };
        mockRepository.findOne.mockResolvedValue(user);

        expect(await service.findOne('test')).toEqual(user);
        expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { username: 'test' } });
    });

    it('should create a user', async () => {
        const user = { username: 'test', password: 'password' };
        mockRepository.create.mockReturnValue(user);
        mockRepository.save.mockResolvedValue(user);

        expect(await service.create(user)).toEqual(user);
        expect(mockRepository.create).toHaveBeenCalledWith(user);
        expect(mockRepository.save).toHaveBeenCalledWith(user);
    });
});
