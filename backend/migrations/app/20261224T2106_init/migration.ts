#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/08b6e71e02693c1d7724e1bc9a767688ac9b5e9afb805f0135e985d476628894/contract';
import endContract from '../../snapshots/08b6e71e02693c1d7724e1bc9a767688ac9b5e9afb805f0135e985d476628894/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'alert_rules',
        columns: [
          col('bloodBankId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('donorsPerRound', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('nextRoundMinutes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('staffCallMinutes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('urgency', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'alert_rules_urgency_check_c5742b8a',
            sql`"urgency" IN ('now', 'today', 'later')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'blood_banks',
        columns: [
          col('accentColor', 'text', {
            notNull: true,
            default: lit('#DB2417'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('city', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('logoUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('senderName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('webAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'blood_requests',
        columns: [
          col('bloodBankId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('bloodGroup', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('completedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currentRound', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('hospitalId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('requesterName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requesterPhone', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('searchRadiusKm', 'int4', {
            notNull: true,
            default: lit(5),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('searching'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('units', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('urgency', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'blood_requests_bloodGroup_check_ad3659ea',
            sql`"bloodGroup" IN ('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-')`,
          ),
          checkExpression(
            'blood_requests_status_check_ef626ebf',
            sql`"status" IN ('searching', 'found', 'arrived', 'completed', 'cancelled')`,
          ),
          checkExpression(
            'blood_requests_urgency_check_c5742b8a',
            sql`"urgency" IN ('now', 'today', 'later')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'donations',
        columns: [
          col('donatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('donorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('hospitalId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('requestId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'donor_alerts',
        columns: [
          col('arrivedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('donorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('requestId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('respondedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('round', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('sentAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('sent'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'donor_alerts_status_check_4fe7d7d2',
            sql`"status" IN ('sent', 'accepted', 'declined', 'stood_down', 'arrived', 'no_show')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'donors',
        columns: [
          col('alertRadiusKm', 'int4', {
            notNull: true,
            default: lit(10),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('alertsEnabled', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('area', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('authUserId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('bloodBankId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('bloodGroup', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lastDonatedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('latitude', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('longitude', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('maxAlertsPerMonth', 'int4', {
            notNull: true,
            default: lit(4),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pausedUntil', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('phone', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'donors_bloodGroup_check_ad3659ea',
            sql`"bloodGroup" IN ('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'hospitals',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('bloodBankId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('latitude', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('licensed', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('longitude', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'staff',
        columns: [
          col('authUserId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('bloodBankId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', {
            notNull: true,
            default: lit('staff'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('staff_role_check_55be2432', sql`"role" IN ('admin', 'staff')`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'alert_rules',
        constraint: 'alert_rules_bloodBankId_urgency_key',
        columns: ['bloodBankId', 'urgency'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'blood_banks',
        constraint: 'blood_banks_slug_key',
        columns: ['slug'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'donor_alerts',
        constraint: 'donor_alerts_requestId_donorId_key',
        columns: ['requestId', 'donorId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'donors',
        constraint: 'donors_authUserId_key',
        columns: ['authUserId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'donors',
        constraint: 'donors_bloodBankId_phone_key',
        columns: ['bloodBankId', 'phone'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'staff',
        constraint: 'staff_authUserId_key',
        columns: ['authUserId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'staff',
        constraint: 'staff_bloodBankId_email_key',
        columns: ['bloodBankId', 'email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'alert_rules',
        index: 'alert_rules_bloodBankId_idx_4ca62281',
        columns: ['bloodBankId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'blood_requests',
        index: 'blood_requests_bloodBankId_idx_4ca62281',
        columns: ['bloodBankId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'blood_requests',
        index: 'blood_requests_bloodBankId_status_idx_c88b105a',
        columns: ['bloodBankId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'blood_requests',
        index: 'blood_requests_hospitalId_idx_94de2e98',
        columns: ['hospitalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'donations',
        index: 'donations_donorId_idx_e0e8e1e7',
        columns: ['donorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'donations',
        index: 'donations_hospitalId_idx_94de2e98',
        columns: ['hospitalId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'donations',
        index: 'donations_requestId_idx_fd667f92',
        columns: ['requestId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'donor_alerts',
        index: 'donor_alerts_donorId_idx_e0e8e1e7',
        columns: ['donorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'donor_alerts',
        index: 'donor_alerts_donorId_status_idx_999e9292',
        columns: ['donorId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'donor_alerts',
        index: 'donor_alerts_requestId_idx_fd667f92',
        columns: ['requestId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'donors',
        index: 'donors_bloodBankId_bloodGroup_idx_82fbb76b',
        columns: ['bloodBankId', 'bloodGroup'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'donors',
        index: 'donors_bloodBankId_idx_4ca62281',
        columns: ['bloodBankId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'hospitals',
        index: 'hospitals_bloodBankId_idx_4ca62281',
        columns: ['bloodBankId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'staff',
        index: 'staff_bloodBankId_idx_4ca62281',
        columns: ['bloodBankId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'alert_rules',
        foreignKey: {
          name: 'alert_rules_bloodBankId_fkey',
          columns: ['bloodBankId'],
          references: { schema: 'public', table: 'blood_banks', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'blood_requests',
        foreignKey: {
          name: 'blood_requests_bloodBankId_fkey',
          columns: ['bloodBankId'],
          references: { schema: 'public', table: 'blood_banks', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'blood_requests',
        foreignKey: {
          name: 'blood_requests_hospitalId_fkey',
          columns: ['hospitalId'],
          references: { schema: 'public', table: 'hospitals', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'donations',
        foreignKey: {
          name: 'donations_donorId_fkey',
          columns: ['donorId'],
          references: { schema: 'public', table: 'donors', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'donations',
        foreignKey: {
          name: 'donations_hospitalId_fkey',
          columns: ['hospitalId'],
          references: { schema: 'public', table: 'hospitals', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'donations',
        foreignKey: {
          name: 'donations_requestId_fkey',
          columns: ['requestId'],
          references: { schema: 'public', table: 'blood_requests', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'donor_alerts',
        foreignKey: {
          name: 'donor_alerts_donorId_fkey',
          columns: ['donorId'],
          references: { schema: 'public', table: 'donors', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'donor_alerts',
        foreignKey: {
          name: 'donor_alerts_requestId_fkey',
          columns: ['requestId'],
          references: { schema: 'public', table: 'blood_requests', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'donors',
        foreignKey: {
          name: 'donors_bloodBankId_fkey',
          columns: ['bloodBankId'],
          references: { schema: 'public', table: 'blood_banks', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'hospitals',
        foreignKey: {
          name: 'hospitals_bloodBankId_fkey',
          columns: ['bloodBankId'],
          references: { schema: 'public', table: 'blood_banks', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'staff',
        foreignKey: {
          name: 'staff_bloodBankId_fkey',
          columns: ['bloodBankId'],
          references: { schema: 'public', table: 'blood_banks', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
