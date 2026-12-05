import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createPool, Pool, PoolConnection  } from 'mysql2/promise';

export type Db = Pick<Pool, 'execute'>;

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  readonly pool: Pool;

  constructor(config: ConfigService) {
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