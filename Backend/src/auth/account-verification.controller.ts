import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpException,
  Post,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { randomUUID } from 'node:crypto';
import { Actor, CurrentActor } from './access';
import { verificationProvider } from './verification-provider';
import { PrismaService } from '../prisma/prisma.service';

class IssueDto {
  @IsOptional() @Matches(/^\+[1-9]\d{7,14}$/) phone?: string;
  @IsOptional() @IsString() @MaxLength(8192) captcha?: string;
}
class ConfirmDto {
  @IsUUID() challenge: string;
  @Matches(/^\d{6}$/) code: string;
}
const lifetime = 5 * 60000;
const rejected = () =>
  new BadRequestException(
    'El código venció, ya fue utilizado o es incorrecto.',
  );

function memberId(actor: Actor) {
  if (actor.kind !== 'member')
    throw new ForbiddenException('Se requiere una cuenta Prime.');
  return actor.userId;
}

@Controller('auth/account-verification')
export class AccountVerificationController {
  constructor(private readonly db: PrismaService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async status(@CurrentActor() actor: Actor) {
    const record = await this.db.accountVerification.findUnique({
      where: { userId: memberId(actor) },
      select: { provider: true, verifiedAt: true },
    });
    const provider = verificationProvider().name;
    return {
      verified: Boolean(record?.verifiedAt && record.provider === provider),
      provider,
      ...(provider === 'google-sms'
        ? { siteKey: process.env.GOOGLE_RECAPTCHA_SITE_KEY }
        : {}),
    };
  }

  @Post('request')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async issue(@CurrentActor() actor: Actor, @Body() dto: IssueDto) {
    const provider = verificationProvider();
    const userId = memberId(actor);
    const challenge = randomUUID();
    const now = new Date();
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const old = await tx.accountVerification.findUnique({
        where: { userId },
      });
      if (old?.verifiedAt && old.provider === provider.name)
        throw new BadRequestException('Tu cuenta ya fue verificada.');
      const inWindow =
        old && now.getTime() - old.windowStart.getTime() < 3600000;
      if (
        old &&
        (now.getTime() - old.issuedAt.getTime() < 60000 ||
          (inWindow && old.sends >= 3))
      )
        throw new HttpException('Espera antes de solicitar otro código.', 429);
      const data = {
        challenge,
        provider: provider.name,
        issuedAt: now,
        windowStart: inWindow ? old.windowStart : now,
        sends: inWindow ? old.sends + 1 : 1,
        handle: null,
        attempts: 0,
        verifiedAt: null,
      };
      await tx.accountVerification.upsert({
        where: { userId },
        create: { userId, ...data },
        update: data,
      });
    });
    const { handle, demoCode } = await provider.issue(
      challenge,
      dto.phone,
      dto.captcha,
    );
    await this.db.accountVerification.updateMany({
      where: { userId, challenge },
      data: { handle },
    });
    return {
      challenge,
      provider: provider.name,
      expiresAt: new Date(now.getTime() + lifetime),
      demoCode,
    };
  }

  @Post('confirm')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async confirm(@CurrentActor() actor: Actor, @Body() dto: ConfirmDto) {
    const provider = verificationProvider();
    const where = {
      userId: memberId(actor),
      challenge: dto.challenge,
      provider: provider.name,
      verifiedAt: null,
      issuedAt: { gt: new Date(Date.now() - lifetime) },
    };
    const reserved = await this.db.accountVerification.updateMany({
      where: { ...where, attempts: { lt: 5 }, handle: { not: null } },
      data: { attempts: { increment: 1 } },
    });
    if (!reserved.count) throw rejected();
    const record = await this.db.accountVerification.findFirst({ where });
    if (
      !record?.handle ||
      !(await provider.confirm(dto.challenge, record.handle, dto.code))
    )
      throw rejected();
    const verifiedAt = new Date();
    const completed = await this.db.accountVerification.updateMany({
      where: {
        ...where,
        issuedAt: { gt: new Date(verifiedAt.getTime() - lifetime) },
      },
      data: { verifiedAt, handle: null },
    });
    if (!completed.count) throw rejected();
    return { verified: true, provider: provider.name };
  }
}
