import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { OnModuleInit } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { UsersService } from '../users/users.service';
import { RidesService } from '../rides/rides.service';

@WebSocketGateway({ cors: { origin: '*' }, allowEIO3: true })
export class WebsocketGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit {
  @WebSocketServer()
  server: Server;

  // Simple in-memory storage for MVP PIN validation
  private activeRidePins = new Map<string, string>();

  constructor(
    private usersService: UsersService,
    private ridesService: RidesService,
  ) {}

  onModuleInit() {
    // Simulate 3 drivers moving around São Luís
    const drivers = [
      { id: 'drv-1', lat: -2.5293, lng: -44.3028 }, // Centro Histórico
      { id: 'drv-2', lat: -2.5034, lng: -44.2982 }, // Ponta d'Areia
      { id: 'drv-3', lat: -2.5367, lng: -44.2750 }, // Renascença
    ];

    setInterval(() => {
      drivers.forEach(drv => {
        // Randomly move them a tiny bit
        drv.lat += (Math.random() - 0.5) * 0.001;
        drv.lng += (Math.random() - 0.5) * 0.001;

        // Broadcast to clients (like the Admin Panel)
        this.server.emit('driver_location_updated', {
          driverId: drv.id,
          lat: drv.lat,
          lng: drv.lng,
        });
      });
    }, 2000); // every 2 seconds
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('driver_location_update')
  async handleLocationUpdate(client: Socket, payload: { driverId: string; lat: number; lng: number }) {
    await this.usersService.updateDriverLocation(payload.driverId, payload.lat, payload.lng);
    // Broadcast to admins or passengers looking at drivers
    this.server.emit('driver_location_updated', payload);
  }

  @SubscribeMessage('ride_requested')
  async handleRideRequest(client: Socket, payload: any) {
    let ride = payload;
    try {
      // Tenta salvar no banco (pode falhar se o passageiro pax-1 não existir ou faltarem campos)
      ride = await this.ridesService.requestRide({
        ...payload,
        originAddress: payload.originAddress ?? 'Origem simulada',
        destAddress: payload.destAddress ?? 'Destino simulado',
      });
    } catch (e) {
      console.log('Aviso: Falha ao salvar no banco (provavelmente DB vazio), seguindo com a simulação...', e.message);
      // Manter a regra de 30% na simulação
      const priceStr = payload.price?.replaceAll('R$ ', '').replaceAll(',', '.') ?? '0';
      const priceNum = parseFloat(priceStr);
      ride = { 
        ...payload, 
        driverEarnings: priceNum * 0.30,
        originAddress: payload.originAddress ?? 'Origem simulada',
        destAddress: payload.destAddress ?? 'Destino simulado' 
      };
    }
    
    // Broadcast para todos os motoristas
    this.server.emit('new_ride_available', ride);
    return ride;
  }

  @SubscribeMessage('ride_accepted')
  async handleRideAccepted(client: Socket, payload: { rideId: string; driverId: string }) {
    // Generate 4-digit PIN
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    this.activeRidePins.set(payload.rideId, pin);

    try {
      const ride = await this.ridesService.acceptRide(payload.rideId, payload.driverId);
      this.server.emit(`ride_status_${payload.rideId}`, { ...ride, pin });
    } catch (e) {
      console.log('Aviso: DB bypass para ride_accepted', e.message);
      this.server.emit(`ride_status_${payload.rideId}`, { status: 'ACCEPTED', rideId: payload.rideId, driverId: payload.driverId, pin });
    }
  }

  @SubscribeMessage('verify_pin')
  async handleVerifyPin(client: Socket, payload: { rideId: string, pin: string }) {
    const expectedPin = this.activeRidePins.get(payload.rideId);
    
    if (expectedPin === payload.pin) {
      this.server.emit(`ride_status_${payload.rideId}`, { status: 'IN_PROGRESS' });
      return { success: true };
    } else {
      return { success: false, message: 'PIN inválido' };
    }
  }

  @SubscribeMessage('ride_started')
  async handleRideStarted(client: Socket, payload: { rideId: string }) {
    // Legacy event, replaced by verify_pin but kept for compatibility
    this.server.emit(`ride_status_${payload.rideId}`, { status: 'IN_PROGRESS' });
  }

  @SubscribeMessage('ride_completed')
  async handleRideCompleted(client: Socket, payload: { rideId: string }) {
    const ride = await this.ridesService.completeRide(payload.rideId);
    this.server.emit(`ride_status_${payload.rideId}`, ride);
  }

  @SubscribeMessage('cancel_ride')
  async handleCancelRide(client: Socket, payload: { rideId: string; reason?: string }) {
    console.log(`Ride cancelled: ${payload.rideId}`);
    this.activeRidePins.delete(payload.rideId);
    
    // Notifica todos que a corrida foi cancelada
    this.server.emit(`ride_status_${payload.rideId}`, { status: 'CANCELLED', rideId: payload.rideId });
    // Também notifica o pool geral caso ainda estivesse disponível
    this.server.emit('ride_cancelled_pool', { rideId: payload.rideId });
    
    return { success: true };
  }
}
