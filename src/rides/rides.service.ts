import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RidesService {
  constructor(private prisma: PrismaService) {}

  // Basic distance formula for MVP
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const p = 0.017453292519943295;    // Math.PI / 180
    const c = Math.cos;
    const a = 0.5 - c((lat2 - lat1) * p)/2 + 
            c(lat1 * p) * c(lat2 * p) * 
            (1 - c((lon2 - lon1) * p))/2;
    return 12742 * Math.asin(Math.sqrt(a)); // 2 * R; R = 6371 km
  }

  async requestRide(data: { 
    passengerId: string; 
    type: 'NORMAL'|'WOMAN'|'BLACK'; 
    originLat: number; 
    originLng: number; 
    originAddress: string; 
    destLat: number; 
    destLng: number; 
    destAddress: string;
    paymentMethod?: 'CREDIT_CARD' | 'PIX' | 'CASH';
  }) {
    const distanceKm = this.calculateDistance(data.originLat, data.originLng, data.destLat, data.destLng);
    
    // Base pricing logic
    let basePrice = 5.00;
    let pricePerKm = 2.00;
    
    if (data.type === 'BLACK') {
        basePrice = 10.00;
        pricePerKm = 3.50;
    }
    
    const estimatedPrice = basePrice + (distanceKm * pricePerKm);
    const driverEarnings = estimatedPrice * 0.30; // Rule: 30% for the driver


    return this.prisma.ride.create({
      data: {
        passengerId: data.passengerId,
        type: data.type,
        originLat: data.originLat,
        originLng: data.originLng,
        originAddress: data.originAddress,
        destLat: data.destLat,
        destLng: data.destLng,
        destAddress: data.destAddress,
        distanceKm,
        estimatedPrice,
        driverEarnings,
        status: 'REQUESTED',
        paymentMethod: data.paymentMethod || 'CASH'
      }
    });
  }

  async acceptRide(rideId: string, driverId: string) {
    return this.prisma.ride.update({
      where: { id: rideId },
      data: { driverId, status: 'ACCEPTED' }
    });
  }

  async completeRide(rideId: string) {
    const ride = await this.prisma.ride.findUnique({ where: { id: rideId } });
    if (!ride) throw new Error('Ride not found');

    // ESG Calculation: ~120g of CO2 per km avoided by using an electric vehicle
    const co2SavedKg = (ride.distanceKm * 120) / 1000;

    const updatedRide = await this.prisma.ride.update({
      where: { id: rideId },
      data: { status: 'COMPLETED', co2SavedKg, finalPrice: ride.estimatedPrice }
    });

    if (updatedRide.driverId) {
      await this.prisma.driver.update({
        where: { id: updatedRide.driverId },
        data: {
          totalRides: { increment: 1 },
          co2SavedKg: { increment: co2SavedKg }
        }
      });
    }

    return updatedRide;
  }
}
