import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required || required.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) throw new ForbiddenException();

    const userPerms = new Set<string>();
    for (const ur of user.roles ?? []) {
      for (const rp of ur.role?.role_permissions ?? []) {
        userPerms.add(`${rp.permission.resource}:${rp.permission.action}`);
      }
    }

    if (!required.every((p) => userPerms.has(p))) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}
