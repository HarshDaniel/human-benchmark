import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    UseGuards,
    Query,
    Body,
    Param,
    Request,
    BadRequestException,
    NotFoundException,
    DefaultValuePipe,
    ParseIntPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { AdminService } from './admin.service';

@Controller('api/admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
    constructor(private adminService: AdminService) { }

    @Get('stats')
    async getStats() {
        return this.adminService.getStats();
    }

    @Get('users')
    async getUsers(
        @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
        @Query('search') search: string,
    ) {
        return this.adminService.getUsers(page, limit, search);
    }

    // GET /api/admin/users/:id - Get single user details
    @Get('users/:id')
    async getUser(@Param('id', ParseIntPipe) id: number) {
        const user = await this.adminService.getUserById(id);
        if (!user) {
            throw new NotFoundException('User not found');
        }
        return user;
    }

    @Post('users')
    async createUser(@Request() req: any, @Body() body: any) {
        try {
            const result: any = await this.adminService.createUser(body);
            return { message: 'User created successfully', userId: result.id };
        } catch (e) {
            const message = e instanceof Error ? e.message : 'Failed to create user';
            throw new BadRequestException(message);
        }
    }

    // PUT /api/admin/users/:id - Update user details
    @Put('users/:id')
    async updateUser(
        @Param('id', ParseIntPipe) id: number,
        @Body() body: { username?: string; email?: string; password?: string },
    ) {
        try {
            await this.adminService.updateUser(id, body);
            return { message: 'User updated successfully' };
        } catch (e) {
            const message = e instanceof Error ? e.message : 'Failed to update user';
            if (message === 'User not found') {
                throw new NotFoundException(message);
            }
            throw new BadRequestException(message);
        }
    }

    @Delete('users/:id')
    async deleteUser(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
        if (req.user.userId === id) {
            throw new BadRequestException('Cannot delete your own account');
        }
        try {
            await this.adminService.deleteUser(id);
            return { message: 'User deleted successfully' };
        } catch (e) {
            const message = e instanceof Error ? e.message : 'Failed to delete user';
            throw new BadRequestException(message);
        }
    }

    @Put('users/:id/admin')
    async toggleAdmin(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
        if (req.user.userId === id) {
            throw new BadRequestException('Cannot change your own admin status');
        }
        try {
            const user = await this.adminService.toggleAdmin(id);
            return { message: `User admin status updated`, isAdmin: !!user.isAdmin };
        } catch (e) {
            throw new NotFoundException('User not found');
        }
    }

    // DELETE /api/admin/users/:id/progress - Reset user progress (delete all scores)
    @Delete('users/:id/progress')
    async resetUserProgress(@Param('id', ParseIntPipe) id: number) {
        try {
            const result = await this.adminService.resetUserProgress(id);
            return {
                message: 'User progress reset successfully',
                deletedScores: result.deletedCount,
            };
        } catch (e) {
            const message = e instanceof Error ? e.message : 'Failed to reset progress';
            if (message === 'User not found') {
                throw new NotFoundException(message);
            }
            throw new BadRequestException(message);
        }
    }
}
