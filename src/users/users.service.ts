import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async createUser(data: { firebaseId?: string; name: string; email: string; phone?: string; role?: 'PASSENGER' | 'DRIVER' | 'ADMIN' }) {
    return this.prisma.user.create({
      data,
    });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async updateDriverLocation(driverId: string, lat: number, lng: number) {
    return this.prisma.driver.update({
      where: { id: driverId },
      data: { currentLat: lat, currentLng: lng, isOnline: true },
    });
  }

  async findNearbyDrivers(lat: number, lng: number, radiusKm: number = 5) {
    // Basic bounding box or PostGIS could be used here. 
    // Using simple Prisma find for the MVP mock
    return this.prisma.driver.findMany({
      where: {
        isOnline: true,
      },
    });
  }
}
