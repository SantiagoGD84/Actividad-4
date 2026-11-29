require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { Pool } = require("pg");

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  const counts = {
    products: await prisma.product.count(),
    lots: await prisma.lot.count(),
    users: await prisma.user.count(),
    movements: await prisma.movement.count()
  };
  console.log(JSON.stringify(counts));
  await prisma.$disconnect();
  await pool.end();
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
