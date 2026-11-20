import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, createParamDecorator } from '@nestjs/common';
import { bearer, verifyToken } from '../token';

export interface VoterSession { kind: 'voter'; storeId: string; phone: string }
interface AdminSession { kind: 'admin'; username: string }

// 토큰 검증 → 요청 객체에 세션을 붙인다. 컨트롤러는 데코레이터로 꺼내 쓴다.
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const t = verifyToken<AdminSession>(bearer(req.headers.authorization));
    if (!t || t.kind !== 'admin') throw new UnauthorizedException();
    req.admin = t.username;
    return true;
  }
}

@Injectable()
export class VoterGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const t = verifyToken<VoterSession>(bearer(req.headers.authorization));
    if (!t || t.kind !== 'voter') throw new UnauthorizedException('본인인증이 필요합니다');
    req.voter = t;
    return true;
  }
}

export const CurrentAdmin = createParamDecorator((_: unknown, ctx: ExecutionContext): string => ctx.switchToHttp().getRequest().admin);
export const CurrentVoter = createParamDecorator((_: unknown, ctx: ExecutionContext): VoterSession => ctx.switchToHttp().getRequest().voter);
