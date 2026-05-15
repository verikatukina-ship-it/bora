import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    try {
      await this.$connect();
      console.log('Conectado ao banco de dados Prisma com sucesso!');
    } catch (e) {
      console.warn('AVISO: Não foi possível conectar ao banco de dados (Prisma). O backend continuará rodando para testes de Socket.IO, mas rotas que dependem do banco falharão.', e.message);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
