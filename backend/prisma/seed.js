require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const categories = [
    "Leches", "Yogures", "Quesos", "Bebidas lácteas",
    "Cremas y mantequillas", "Derivados lácteos"
  ];
  for (const name of categories) {
    await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  }

  const passwordHash = await bcrypt.hash("BuenaLeche2026!", 10);
  await prisma.user.upsert({
    where: { email: "admin@buenaleche.com" },
    update: {},
    create: { name: "Santiago Garzón", email: "admin@buenaleche.com", passwordHash, role: "ADMINISTRADOR" }
  });
  await prisma.user.upsert({
    where: { email: "operario@buenaleche.com" },
    update: {},
    create: { name: "Operario de inventario", email: "operario@buenaleche.com", passwordHash, role: "OPERARIO" }
  });

  const catalog = [
    ["BL-001","Leche entera","Leche pasteurizada entera","Leches","Caja 1 L","Unidad",20],
    ["BL-002","Leche deslactosada","Leche deslactosada","Leches","Caja 1 L","Unidad",15],
    ["BL-003","Leche descremada","Leche descremada","Leches","Caja 1 L","Unidad",15],
    ["BL-004","Yogur natural","Yogur natural sin azúcar","Yogures","Pote 500 g","Unidad",25],
    ["BL-005","Yogur de fresa","Yogur con sabor a fresa","Yogures","Pote 500 g","Unidad",25],
    ["BL-006","Yogur de mora","Yogur con sabor a mora","Yogures","Pote 500 g","Unidad",25],
    ["BL-007","Queso campesino","Queso fresco campesino","Quesos","Paquete 500 g","Kilogramo",10],
    ["BL-008","Queso doble crema","Queso doble crema","Quesos","Paquete 500 g","Kilogramo",10],
    ["BL-009","Queso mozzarella","Queso mozzarella","Quesos","Paquete 1 kg","Kilogramo",10],
    ["BL-010","Crema de leche","Crema pasteurizada","Cremas y mantequillas","Bolsa 500 ml","Litro",12],
    ["BL-011","Mantequilla","Mantequilla sin sal","Cremas y mantequillas","Paquete 250 g","Unidad",12],
    ["BL-012","Kumis","Bebida láctea fermentada","Bebidas lácteas","Botella 1 L","Unidad",20],
    ["BL-013","Arequipe","Arequipe tradicional","Derivados lácteos","Tarro 500 g","Unidad",15]
  ];
  for (const [code,name,description,category,presentation,unit,minimumStock] of catalog) {
    const cat = await prisma.category.findUnique({ where: { name: category } });
    await prisma.product.upsert({
      where: { code },
      update: {},
      create: { code, name, description, categoryId: cat.id, presentation, unit, minimumStock }
    });
  }
  console.log("Datos iniciales cargados");
}

main().finally(() => prisma.$disconnect());
