import { Module } from '@nestjs/common';
import { RoleController } from './role.controller';
import { RoleService } from './role.service';
import { ClientAuthGuard } from '~/modules/@share/auth/client-auth.guard';

@Module({
  controllers: [RoleController],
  providers: [RoleService, ClientAuthGuard],
  exports: [RoleService],
})
export class RoleModule {}
