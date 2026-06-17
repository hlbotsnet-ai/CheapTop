/**
 * Integration test: verifies DB connectivity and basic ORM operations.
 * Requires postgres_test container (docker-compose.test.yml) to be running.
 */
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const TEST_DB_URL =
  process.env.DATABASE_URL ||
  'postgresql://cheaptop_test:test_secret@localhost:5434/cheaptop_test';

describe('Database integration', () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    const adapter = new PrismaPg({ connectionString: TEST_DB_URL });
    prisma = new PrismaClient({ adapter });
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('connects to the test database', async () => {
    // Simple query to verify connection
    const result = await prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) as count FROM information_schema.tables
      WHERE table_schema = 'public'
    `;
    expect(Number(result[0].count)).toBeGreaterThanOrEqual(0);
  });

  it('can create and retrieve a role', async () => {
    const name = `test_role_${Date.now()}`;
    const role = await prisma.role.create({
      data: { name, description: 'Integration test role' },
    });

    expect(role.id).toBeDefined();
    expect(role.name).toBe(name);

    await prisma.role.delete({ where: { id: role.id } });
  });

  it('can create and retrieve a setting', async () => {
    const key = `test_key_${Date.now()}`;
    const setting = await prisma.setting.create({
      data: { key, value: 'test_value', type: 'string', group: 'test' },
    });

    expect(setting.key).toBe(key);
    expect(setting.value).toBe('test_value');

    await prisma.setting.delete({ where: { key } });
  });
});
