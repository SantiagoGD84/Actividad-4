require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.movement.deleteMany();
  await prisma.lot.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.user.deleteMany();

  const categories = [
    "Leches", "Yogures", "Quesos", "Bebidas lácteas",
    "Cremas y mantequillas", "Derivados lácteos"
  ];
  for (const name of categories) {
    await prisma.category.create({ data: { name } });
  }

  const passwordHash = await bcrypt.hash("BuenaLeche2026!", 10);
  await prisma.user.create({
    data: { name: "Santiago Garzón", email: "admin@buenaleche.com", passwordHash, role: "ADMINISTRADOR" }
  });
  await prisma.user.create({
    data: { name: "Andrea Supervisora", email: "supervisor@buenaleche.com", passwordHash, role: "SUPERVISOR" }
  });
  await prisma.user.create({
    data: { name: "Operario de inventario", email: "operario@buenaleche.com", passwordHash, role: "OPERARIO" }
  });
  await prisma.user.create({
    data: { name: "Auditor interno", email: "auditor@buenaleche.com", passwordHash, role: "AUDITOR" }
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
    await prisma.product.create({
      data: { code, name, description, categoryId: cat.id, presentation, unit, minimumStock }
    });
  }

  const supplier=await prisma.supplier.create({data:{name:"Lácteos Andinos S.A.S.",phone:"6015550101",email:"ventas@lacteosandinos.com"}});
  const p1=await prisma.product.findUnique({where:{code:"BL-001"}});
  const p4=await prisma.product.findUnique({where:{code:"BL-004"}});
  const p7=await prisma.product.findUnique({where:{code:"BL-007"}});
  const p10=await prisma.product.findUnique({where:{code:"BL-010"}});
  const lot1=await prisma.lot.create({data:{code:"L-2026-001",productId:p1.id,productionDate:new Date("2026-11-20"),entryDate:new Date("2026-11-21"),expirationDate:new Date("2026-12-12"),initialQuantity:120,availableQuantity:78,temperature:4,location:"Cuarto frío",status:"DISPONIBLE"}});
  await prisma.lot.create({data:{code:"L-2026-002",productId:p4.id,productionDate:new Date("2026-11-18"),entryDate:new Date("2026-11-19"),expirationDate:new Date("2026-12-05"),initialQuantity:80,availableQuantity:18,temperature:5,location:"Zona de refrigeración",status:"DISPONIBLE"}});
  await prisma.lot.create({data:{code:"L-2026-003",productId:p7.id,productionDate:new Date("2026-10-20"),entryDate:new Date("2026-10-22"),expirationDate:new Date("2026-11-22"),initialQuantity:50,availableQuantity:10,temperature:4,location:"Cuarto frío",status:"VENCIDO"}});
  await prisma.lot.create({data:{code:"L-2026-004",productId:p10.id,productionDate:new Date("2026-11-01"),entryDate:new Date("2026-11-02"),expirationDate:new Date("2026-12-28"),initialQuantity:60,availableQuantity:0,temperature:5,location:"Zona de refrigeración",status:"AGOTADO"}});
  const admin=await prisma.user.findUnique({where:{email:"admin@buenaleche.com"}});
  await prisma.movement.create({data:{type:"ENTRADA",productId:p1.id,lotId:lot1.id,quantity:120,date:new Date("2026-11-21"),reason:"Compra",destination:"Cuarto frío",supplierId:supplier.id,observations:"Ingreso inicial",userId:admin.id}});
  await prisma.movement.create({data:{type:"SALIDA",productId:p1.id,lotId:lot1.id,quantity:42,date:new Date("2026-11-24"),reason:"Despacho",destination:"Centro distribuidor Norte",observations:"Pedido BL-100",userId:admin.id}});
  console.log("Datos iniciales cargados");
}

main().finally(() => prisma.$disconnect());
