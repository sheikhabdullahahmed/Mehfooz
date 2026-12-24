#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/5439252e28eb279e53de77f252b36d51f0e81f0601a695f3358cc72185ed0323/contract';
import startContract from '../../snapshots/5439252e28eb279e53de77f252b36d51f0e81f0601a695f3358cc72185ed0323/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/8cca2a9c369e00a9ab3473117542153c3f4f92c5862d07431d81930efe537b2f/contract';
import endContract from '../../snapshots/8cca2a9c369e00a9ab3473117542153c3f4f92c5862d07431d81930efe537b2f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'blood_requests',
        column: col('foundAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'blood_requests',
        column: col('needsStaffAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'blood_requests',
        column: col('nextRoundAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'blood_requests',
        column: col('startedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'donor_alerts',
        column: col('distanceKm', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'donor_alerts',
        column: col('etaMinutes', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'donor_alerts',
        column: col('noAnswerAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'blood_requests',
        index: 'blood_requests_bloodBankId_requesterPhone_idx_b7aea075',
        columns: ['bloodBankId', 'requesterPhone'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
