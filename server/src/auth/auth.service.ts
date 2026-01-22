import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { User } from '../users/user.entity';

@Injectable()
export class AuthService {
    constructor(
        private usersService: UsersService,
        private jwtService: JwtService,
    ) { }

    async validateUser(username: string, pass: string): Promise<any> {
        const user = await this.usersService.findOne(username);
        if (user && (await bcrypt.compare(pass, user.password))) {
            const { password, ...result } = user;
            return result;
        }
        return null;
    }

    async login(user: any) {
        const payload = { username: user.username, sub: user.id, isAdmin: user.isAdmin };
        return {
            token: this.jwtService.sign(payload),
            username: user.username,
            message: 'Logged in successfully', // Maintaining mostly same response structure
        };
    }

    async register(username: string, email: string, pass: string) {
        const hashedPassword = await bcrypt.hash(pass, 10);
        const newUser = await this.usersService.create({
            username,
            email,
            password: hashedPassword,
        });

        // Auto login after register functionality (optional, but good UX)
        // The previous implementation returned a token on register
        const payload = { username: newUser.username, sub: newUser.id, isAdmin: newUser.isAdmin };
        return {
            token: this.jwtService.sign(payload),
            username: newUser.username,
            message: 'User registered successfully',
        };
    }
}
