import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  // ── Roles ──────────────────────────────────────────────────
  const roleNames = ['super_admin', 'admin', 'editor', 'viewer', 'customer'];
  const roles: Record<string, { id: string }> = {};

  for (const name of roleNames) {
    const role = await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description: `${name} role` },
    });
    roles[name] = role;
    console.log(`  Role: ${name}`);
  }

  // ── Permissions ────────────────────────────────────────────
  const permissions = [
    { resource: 'pages', action: 'read' },
    { resource: 'pages', action: 'create' },
    { resource: 'pages', action: 'update' },
    { resource: 'pages', action: 'delete' },
    { resource: 'games', action: 'read' },
    { resource: 'games', action: 'create' },
    { resource: 'games', action: 'update' },
    { resource: 'games', action: 'delete' },
    { resource: 'users', action: 'read' },
    { resource: 'users', action: 'create' },
    { resource: 'users', action: 'update' },
    { resource: 'users', action: 'delete' },
    { resource: 'orders', action: 'read' },
    { resource: 'orders', action: 'update' },
    { resource: 'payments', action: 'refund' },
    { resource: 'audit_logs', action: 'read' },
    { resource: 'settings', action: 'read' },
    { resource: 'settings', action: 'update' },
    { resource: 'roles', action: 'manage' },
    { resource: 'media', action: 'read' },
    { resource: 'media', action: 'upload' },
    { resource: 'media', action: 'delete' },
    { resource: 'support', action: 'read' },
    { resource: 'support', action: 'create' },
    { resource: 'support', action: 'update' },
    { resource: 'support', action: 'delete' },
  ];

  const permMap: Record<string, { id: string }> = {};
  for (const p of permissions) {
    const perm = await prisma.permission.upsert({
      where: { resource_action: { resource: p.resource, action: p.action } },
      update: {},
      create: p,
    });
    permMap[`${p.resource}:${p.action}`] = perm;
  }
  console.log(`  Permissions: ${permissions.length} created`);

  // ── Role-Permission assignments ────────────────────────────
  const rolePerms: Record<string, string[]> = {
    super_admin: permissions.map((p) => `${p.resource}:${p.action}`),
    admin: [
      'pages:read', 'pages:create', 'pages:update', 'pages:delete',
      'games:read', 'games:create', 'games:update', 'games:delete',
      'users:read', 'users:create', 'users:update',
      'orders:read', 'orders:update',
      'settings:read', 'settings:update',
      'media:read', 'media:upload', 'media:delete',
      'support:read', 'support:update',
    ],
    editor: [
      'pages:read', 'pages:create', 'pages:update',
      'games:read',
      'media:read', 'media:upload',
    ],
    viewer: ['pages:read', 'games:read', 'media:read'],
    customer: ['games:read', 'orders:read'],
  };

  for (const [roleName, permKeys] of Object.entries(rolePerms)) {
    const roleId = roles[roleName].id;
    for (const key of permKeys) {
      if (!permMap[key]) continue;
      await prisma.rolePermission.upsert({
        where: {
          role_id_permission_id: {
            role_id: roleId,
            permission_id: permMap[key].id,
          },
        },
        update: {},
        create: { role_id: roleId, permission_id: permMap[key].id },
      });
    }
  }
  console.log('  Role permissions assigned');

  // ── Super Admin user ───────────────────────────────────────
  const passwordHash = await argon2.hash('Admin@123456');
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@cheaptop.vn' },
    update: {},
    create: {
      email: 'superadmin@cheaptop.vn',
      password_hash: passwordHash,
      full_name: 'Super Admin',
      is_active: true,
      is_email_verified: true,
    },
  });

  await prisma.userRole.upsert({
    where: {
      user_id_role_id: {
        user_id: superAdmin.id,
        role_id: roles['super_admin'].id,
      },
    },
    update: {},
    create: { user_id: superAdmin.id, role_id: roles['super_admin'].id },
  });
  console.log(`  Super admin: ${superAdmin.email} (password: Admin@123456)`);

  // ── Default Settings ───────────────────────────────────────
  const settings = [
    { key: 'site_name', value: 'CheapTop', type: 'string', group: 'general' },
    { key: 'site_description', value: 'Game Top-Up Platform', type: 'string', group: 'general' },
    { key: 'site_logo_url', value: '', type: 'string', group: 'general' },
    { key: 'maintenance_mode', value: 'false', type: 'boolean', group: 'general' },
    { key: 'currency', value: 'VND', type: 'string', group: 'commerce' },
    { key: 'points_per_vnd', value: '1000', type: 'number', group: 'loyalty' },
  ];

  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }
  console.log(`  Settings: ${settings.length} default entries`);

  // ── Default Menus ──────────────────────────────────────────
  await prisma.menu.upsert({
    where: { name: 'Header Menu' },
    update: {},
    create: { name: 'Header Menu', location: 'header' },
  });
  await prisma.menu.upsert({
    where: { name: 'Footer Menu' },
    update: {},
    create: { name: 'Footer Menu', location: 'footer' },
  });
  console.log('  Menus: header, footer created');

  // ── Sample Game Categories ─────────────────────────────────
  const categories = [
    { name: 'Nhập vai (RPG)', slug: 'rpg' },
    { name: 'Bắn súng (FPS)', slug: 'fps' },
    { name: 'Chiến thuật (MOBA)', slug: 'moba' },
    { name: 'Thể thao', slug: 'sports' },
    { name: 'Battle Royale', slug: 'battle-royale' },
  ];

  for (const cat of categories) {
    await prisma.gameCategory.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { ...cat, is_active: true },
    });
  }
  console.log(`  Game categories: ${categories.length} created`);

  console.log('\nSeed complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
