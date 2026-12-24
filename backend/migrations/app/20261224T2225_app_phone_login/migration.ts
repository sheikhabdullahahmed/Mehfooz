#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/5439252e28eb279e53de77f252b36d51f0e81f0601a695f3358cc72185ed0323/contract';
import endContract from '../../snapshots/5439252e28eb279e53de77f252b36d51f0e81f0601a695f3358cc72185ed0323/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/973d3bb02753379ee892d04c83b0b8e855c6f4d1c2c266f4c3497582b01a98a6/contract';
import startContract from '../../snapshots/973d3bb02753379ee892d04c83b0b8e855c6f4d1c2c266f4c3497582b01a98a6/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'otp_codes',
        columns: [
          col('attempts', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('codeHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('phone', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'sessions',
        column: col('phone', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'otp_codes',
        index: 'otp_codes_phone_idx_8db23f45',
        columns: ['phone'],
      }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'otp_codes' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
