import { Module } from '@nestjs/common';
import { AuthController } from './login/auth.controller.js';
import { AuthService } from './login/auth.service.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
