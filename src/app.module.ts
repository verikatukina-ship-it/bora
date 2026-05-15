import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { RidesModule } from './rides/rides.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { WebsocketModule } from './websocket/websocket.module';

@Module({
  imports: [RidesModule, UsersModule, AuthModule, WebsocketModule],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
