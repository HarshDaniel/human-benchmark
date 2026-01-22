import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { User } from '../users/user.entity';
import { Score } from '../scores/score.entity';

@Module({
    imports: [TypeOrmModule.forFeature([User, Score])], // Needs both repos
    providers: [AdminService],
    controllers: [AdminController],
})
export class AdminModule { }
