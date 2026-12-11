import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createPool, Pool, PoolConnection  } from 'mysql2/promise';
import { readFileSync } from 'node:fs';

export type Db = Pick<Pool, 'execute'>;

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly pool: Pool;

  constructor(config: ConfigService) {
    const caPath = config.get<string>('DB_SSL_CA');
    
    this.pool = createPool({
      host: config.get<string>('DB_HOST'),
      port: Number(config.get('DB_PORT')),
      user: config.get<string>('DB_USER'),
      password: config.get<string>('DB_PASSWORD'),
      database: config.get<string>('DB_NAME'),
      connectionLimit: 10,
      supportBigNumbers: true,
      bigNumberStrings: true,
      timezone: 'Z',
      ssl: caPath ? { ca: readFileSync(caPath) } : undefined,
    });
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  async withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
    const conn = await this.pool.getConnection(); //Pojedyńcze połączenie
    try {
      await conn.beginTransaction();
      const result = await fn(conn);              //Wstawienie kwerend
      await conn.commit();                        //Zatwierdzenie
      return result;
    } catch (err) {
      await conn.rollback().catch(() => undefined); //Rollback - cofnięcie zmian
      throw err;
    } finally {
      conn.release();
    }
  }
}