#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/08b6e71e02693c1d7724e1bc9a767688ac9b5e9afb805f0135e985d476628894/contract';
import startContract from '../../snapshots/08b6e71e02693c1d7724e1bc9a767688ac9b5e9afb805f0135e985d476628894/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/973d3bb02753379ee892d04c83b0b8e855c6f4d1c2c266f4c3497582b01a98a6/contract';
import endContract from '../../snapshots/973d3bb02753379ee892d04c83b0b8e855c6f4d1c2c266f4c3497582b01a98a6/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'staff',
        constraint: 'staff_bloodBankId_email_key',
      }),
      this.createTable({
        schema: 'public',
        table: 'platform_admins',
        columns: [
          col('authUserId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'sessions',
        columns: [
          col('adminId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('staffId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('tokenHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'setup_links',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('staffId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('tokenHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'blood_banks',
        column: col('phone', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'blood_banks',
        column: col('status', 'text', {
          notNull: true,
          default: lit('active'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'staff',
        column: col('active', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'staff',
        column: col('lastLoginAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'blood_banks',
        constraint: 'blood_banks_status_check_697c26d8',
        expression: sql`"status" IN ('active', 'suspended')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'platform_admins',
        constraint: 'platform_admins_authUserId_key',
        columns: ['authUserId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'platform_admins',
        constraint: 'platform_admins_email_key',
        columns: ['email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'sessions',
        constraint: 'sessions_tokenHash_key',
        columns: ['tokenHash'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'setup_links',
        constraint: 'setup_links_staffId_key',
        columns: ['staffId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'setup_links',
        constraint: 'setup_links_tokenHash_key',
        columns: ['tokenHash'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'staff',
        constraint: 'staff_email_key',
        columns: ['email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'sessions',
        index: 'sessions_adminId_idx_530179db',
        columns: ['adminId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'sessions',
        index: 'sessions_staffId_idx_ce92c64e',
        columns: ['staffId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'sessions',
        foreignKey: {
          name: 'sessions_adminId_fkey',
          columns: ['adminId'],
          references: { schema: 'public', table: 'platform_admins', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'sessions',
        foreignKey: {
          name: 'sessions_staffId_fkey',
          columns: ['staffId'],
          references: { schema: 'public', table: 'staff', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'setup_links',
        foreignKey: {
          name: 'setup_links_staffId_fkey',
          columns: ['staffId'],
          references: { schema: 'public', table: 'staff', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'alert_rules' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'blood_banks' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'blood_requests' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'donations' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'donor_alerts' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'donors' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'hospitals' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'platform_admins' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'sessions' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'setup_links' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'staff' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
