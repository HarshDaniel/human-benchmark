import { Controller, Post, Body, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('api')
export class AuthController {
    constructor(private authService: AuthService) { }

    @Post('login')
    async login(@Body() loginDto: LoginDto) {
        const user = await this.authService.validateUser(loginDto.username, loginDto.password);
        if (!user) {
            throw new BadRequestException('Invalid username or password');
        }
        return this.authService.login(user);
    }

    @Post('register')
    async register(@Body() registerDto: RegisterDto) {
        try {
            return await this.authService.register(
                registerDto.username,
                registerDto.email,
                registerDto.password
            );
        } catch (error) {
            if (error.code === '23505' || error.message.includes('unique')) {
                throw new BadRequestException('Username already exists');
            }
            throw error;
        }
    }
}
