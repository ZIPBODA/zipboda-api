import { Body, Controller, Get, Put } from '@nestjs/common';
import { Auth } from '@/common/decorators/auth.decorator.js';
import { ClientMetaOf, type ClientMeta } from '@/common/decorators/client-meta.decorator.js';
import { CurrentAuth } from '@/common/decorators/current-auth.decorator.js';
import type { AccessTokenClaims } from '@/common/security/access-token.service.js';
import { ProfileUpdateRequest } from './dto/profile.request.js';
import type { ProfileResponse } from './dto/profile.response.js';
import { ProfileService } from './profile.service.js';

@Controller('me')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  /** API-090 프로필 조회 */
  @Get('profile')
  @Auth()
  get(@CurrentAuth() auth: AccessTokenClaims): Promise<ProfileResponse> {
    return this.profileService.get(auth);
  }

  /** API-091 프로필 수정 */
  @Put('profile')
  @Auth()
  update(
    @CurrentAuth() auth: AccessTokenClaims,
    @Body() body: ProfileUpdateRequest,
    @ClientMetaOf() client: ClientMeta,
  ): Promise<ProfileResponse> {
    return this.profileService.update(auth, body, client);
  }
}
