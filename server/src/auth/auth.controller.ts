import { Controller, Request, Post, UseGuards, Body, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('api') // Match Express route paths
export class AuthController {
    constructor(private authService: AuthService) { }

    @Post('login')
    async login(@Body() req: any) {
        if (!req.username || !req.password) {
            throw new BadRequestException('Username and password are required');
        }
        // We manually call validateUser here or could use LocalStrategy
        // Since existing app doesn't seem to use passport-local, doing manual validation is fine too
        const user = await this.authService.validateUser(req.username, req.password);
        if (!user) {
            throw new BadRequestException('Invalid username or password');
        }
        return this.authService.login(user);
    }

    @Post('register')
    async register(@Body() req: any) {
        // Basic validation manual check (ClassValidator is better but let's match logic first)
        // Note: In a real migration, we should use DTOs with ClassValidator
        if (!req.username || req.username.length < 3) {
            throw new BadRequestException('Username must be at least 3 characters long');
        }
        // Simple password check to match regex
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!req.password || !passwordRegex.test(req.password)) {
            throw new BadRequestException('Password does not meet complexity requirements');
        }

        try {
            return await this.authService.register(req.username, req.email, req.password);
        } catch (error) {
            if (error.code === '23505' || error.message.includes('unique')) { // Postgres (23505) or general unique error
                throw new BadRequestException('Username already exists');
            }
            throw error;
        }
    }
}
