import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class AdminGuard implements CanActivate {
    canActivate(
        context: ExecutionContext,
    ): boolean | Promise<boolean> | Observable<boolean> {
        const request = context.switchToHttp().getRequest();
        const user = request.user;

        if (user && (user.isAdmin === 1 || user.isAdmin === true || user.isAdmin === '1')) { // Handle potential type variances
            return true;
        }

        throw new ForbiddenException('Admin access required');
    }
}
