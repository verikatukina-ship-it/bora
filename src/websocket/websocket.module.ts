import { Module } from '@nestjs/common';
import { WebsocketGateway } from './websocket.gateway';
import { RidesModule } from '../rides/rides.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [RidesModule, UsersModule],
  providers: [WebsocketGateway],
  exports: [WebsocketGateway],
})
export class WebsocketModule {}
