import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
  // In a real scenario, this would verify a Firebase token
  // For MVP with mocked credentials, we just return a simple payload.
  async verifyToken(token: string) {
    if (token === 'mock-token') {
      return { uid: 'mock-uid', email: 'mock@bora.com' };
    }
    throw new Error('Invalid token');
  }
}
