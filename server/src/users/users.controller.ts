import {
    Controller,
    Get,
    Put,
    Delete,
    Request,
    Param,
    Body,
    UseGuards,
    ForbiddenException,
    NotFoundException,
    UnauthorizedException,
    BadRequestException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from './users.service';

@Controller('api/user')
export class UsersController {
    constructor(private usersService: UsersService) { }

    // GET /api/user/:username - Get user profile
    @UseGuards(JwtAuthGuard)
    @Get(':username')
    async getProfile(@Request() req: any, @Param('username') username: string) {
        // Verify user can only access their own profile
        if (req.user.username !== username) {
            throw new ForbiddenException('Access denied');
        }

        const user = await this.usersService.findOne(username);
        if (!user) {
            throw new NotFoundException('User not found');
        }

        // Return only safe fields (exclude password)
        return {
            username: user.username,
            email: user.email,
            created_at: user.createdAt,
        };
    }

    // PUT /api/user/:username - Update email
    @UseGuards(JwtAuthGuard)
    @Put(':username')
    async updateEmail(
        @Request() req: any,
        @Param('username') username: string,
        @Body('email') email: string,
    ) {
        // Verify user can only update their own profile
        if (req.user.username !== username) {
            throw new ForbiddenException('Access denied');
        }

        await this.usersService.updateByUsername(username, { email });
        return { message: 'Profile updated successfully' };
    }

    // PUT /api/user/:username/password - Change password
    @UseGuards(JwtAuthGuard)
    @Put(':username/password')
    async changePassword(
        @Request() req: any,
        @Param('username') username: string,
        @Body() body: { currentPassword: string; newPassword: string },
    ) {
        // Verify user can only update their own password
        if (req.user.username !== username) {
            throw new ForbiddenException('Access denied');
        }

        if (!body.currentPassword || !body.newPassword) {
            throw new BadRequestException('Current password and new password are required');
        }

        // Validate new password complexity
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(body.newPassword)) {
            throw new BadRequestException(
                'New password must contain at least one uppercase letter, one lowercase letter, one number, and one symbol',
            );
        }

        // Verify current password
        const isValid = await this.usersService.verifyPassword(username, body.currentPassword);
        if (!isValid) {
            throw new UnauthorizedException('Current password is incorrect');
        }

        await this.usersService.updatePassword(username, body.newPassword);
        return { message: 'Password updated successfully' };
    }

    // DELETE /api/user/:username - Delete account
    @UseGuards(JwtAuthGuard)
    @Delete(':username')
    async deleteAccount(
        @Request() req: any,
        @Param('username') username: string,
        @Body('password') password: string,
    ) {
        // Verify user can only delete their own account
        if (req.user.username !== username) {
            throw new ForbiddenException('Access denied');
        }

        if (!password) {
            throw new BadRequestException('Password is required for account deletion');
        }

        // Verify password
        const isValid = await this.usersService.verifyPassword(username, password);
        if (!isValid) {
            throw new UnauthorizedException('Incorrect password');
        }

        await this.usersService.deleteUserWithScores(username);
        return { message: 'Account deleted successfully' };
    }
}
