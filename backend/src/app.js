require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

const permissions = {
  ADMINISTRADOR:["all"], SUPERVISOR:["read","alerts","reports"],
  OPERARIO:["read","entry","exit"], AUDITOR:["read","reports"]
};
const secret = process.env.JWT_SECRET || "desarrollo-buena-leche-2026";

function auth(req,res,next){
  const header=req.headers.authorization;
  if(!header?.startsWith("Bearer ")) return res.status(401).json({message:"Token requerido"});
  try{req.user=jwt.verify(header.slice(7),secret);next();}
  catch{return res.status(401).json({message:"Token inválido o vencido"});}
}

function requireRole(...roles){
  return (req,res,next)=>{
    if(!roles.includes(req.user.role)) return res.status(403).json({message:"No tiene permisos para esta operación"});
    next();
  };
}

app.post("/api/auth/login",async(req,res,next)=>{
  try{
    const {email,password}=req.body;
    const user=await prisma.user.findUnique({where:{email:email?.toLowerCase()}});
    if(!user || !user.active || !bcrypt.compareSync(password||"",user.passwordHash))
      return res.status(401).json({message:"Correo o contraseña incorrectos"});
    const token=jwt.sign({id:user.id,name:user.name,email:user.email,role:user.role},secret,{expiresIn:process.env.JWT_EXPIRES_IN||"8h"});
    res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role,permissions:permissions[user.role]}});
  }catch(error){next(error);}
});

app.get("/api/health",async(req,res,next)=>{
  try{
    await prisma.$queryRaw`SELECT 1`;
    res.json({status:"ok",database:"postgresql",connected:true});
  }catch(error){res.status(503).json({status:"error",database:"postgresql",connected:false,message:error.message});}
});

app.get("/api/products",async(req,res,next)=>{
  try{
    const {search,category}=req.query;
    const products=await prisma.product.findMany({
      where:{
        ...(search?{OR:[{code:{contains:search,mode:"insensitive"}},{name:{contains:search,mode:"insensitive"}}]}:{}),
        ...(category?{category:{name:category}}:{})
      },
      include:{category:true},
      orderBy:{id:"asc"}
    });
    res.json(products.map(p=>({...p,category:p.category.name})));
  }catch(error){next(error);}
});

app.post("/api/products",auth,requireRole("ADMINISTRADOR","OPERARIO","SUPERVISOR"),async(req,res,next)=>{
  try{
    if(!req.body.code||!req.body.name) return res.status(400).json({message:"Código y nombre son obligatorios"});
    const category=await prisma.category.findUnique({where:{name:req.body.category||"Leches"}});
    if(!category) return res.status(400).json({message:"Categoría no válida"});
    const product=await prisma.product.create({data:{
      code:req.body.code,name:req.body.name,description:req.body.description||"",
      categoryId:category.id,presentation:req.body.presentation||"",unit:req.body.unit||"Unidad",
      minimumStock:Number(req.body.minimumStock||0),active:req.body.active!==false
    },include:{category:true}});
    res.status(201).json({...product,category:product.category.name});
  }catch(error){
    if(error.code==="P2002") return res.status(409).json({message:"El código ya existe"});
    next(error);
  }
});

app.get("/api/products/:id",async(req,res,next)=>{
  try{
    const product=await prisma.product.findUnique({where:{id:Number(req.params.id)},include:{category:true}});
    if(!product) return res.status(404).json({message:"Producto no encontrado"});
    res.json({...product,category:product.category.name});
  }catch(error){next(error);}
});

app.put("/api/products/:id",auth,requireRole("ADMINISTRADOR","OPERARIO","SUPERVISOR"),async(req,res,next)=>{
  try{
    const existing=await prisma.product.findUnique({where:{id:Number(req.params.id)}});
    if(!existing) return res.status(404).json({message:"Producto no encontrado"});
    const category=req.body.category?await prisma.category.findUnique({where:{name:req.body.category}}):null;
    const product=await prisma.product.update({where:{id:existing.id},data:{
      code:req.body.code??existing.code,name:req.body.name??existing.name,
      description:req.body.description??existing.description,
      categoryId:category?.id??existing.categoryId,presentation:req.body.presentation??existing.presentation,
      unit:req.body.unit??existing.unit,minimumStock:req.body.minimumStock!==undefined?Number(req.body.minimumStock):existing.minimumStock,
      active:req.body.active!==undefined?req.body.active:existing.active
    },include:{category:true}});
    res.json({...product,category:product.category.name});
  }catch(error){
    if(error.code==="P2002") return res.status(409).json({message:"El código ya existe"});
    next(error);
  }
});

app.delete("/api/products/:id",auth,requireRole("ADMINISTRADOR"),async(req,res,next)=>{
  try{
    await prisma.product.delete({where:{id:Number(req.params.id)}});
    res.status(204).send();
  }catch(error){
    if(error.code==="P2025") return res.status(404).json({message:"Producto no encontrado"});
    next(error);
  }
});

app.get("/api/lots",async(req,res,next)=>{
  try{
    const lots=await prisma.lot.findMany({include:{product:true},orderBy:{expirationDate:"asc"}});
    res.json(lots);
  }catch(error){next(error);}
});

app.post("/api/lots",auth,requireRole("ADMINISTRADOR","OPERARIO","SUPERVISOR"),async(req,res,next)=>{
  try{
    const initialQuantity=Number(req.body.initialQuantity);
    if(!Number.isInteger(initialQuantity)||initialQuantity<0) return res.status(400).json({message:"Cantidad inicial inválida"});
    const lot=await prisma.lot.create({data:{
      code:req.body.code,productId:Number(req.body.productId),
      productionDate:new Date(req.body.productionDate),entryDate:new Date(req.body.entryDate),
      expirationDate:new Date(req.body.expirationDate),initialQuantity,
      availableQuantity:Number(req.body.availableQuantity??initialQuantity),
      temperature:req.body.temperature===null||req.body.temperature===""?null:Number(req.body.temperature),
      location:req.body.location||"Área de almacenamiento",
      status:req.body.status||"DISPONIBLE"
    },include:{product:true}});
    res.status(201).json(lot);
  }catch(error){
    if(error.code==="P2002") return res.status(409).json({message:"El código de lote ya existe"});
    if(error.code==="P2003") return res.status(400).json({message:"Producto no válido"});
    next(error);
  }
});

app.put("/api/lots/:id",auth,requireRole("ADMINISTRADOR","OPERARIO","SUPERVISOR"),async(req,res,next)=>{
  try{
    const lot=await prisma.lot.update({where:{id:Number(req.params.id)},data:{
      ...(req.body.code&&{code:req.body.code}),
      ...(req.body.location&&{location:req.body.location}),
      ...(req.body.temperature!==undefined&&{temperature:req.body.temperature===null||req.body.temperature===""?null:Number(req.body.temperature)}),
      ...(req.body.availableQuantity!==undefined&&{availableQuantity:Number(req.body.availableQuantity)}),
      ...(req.body.status&&{status:req.body.status})
    },include:{product:true}});
    res.json(lot);
  }catch(error){next(error);}
});

app.get("/api/movements",async(req,res,next)=>{
  try{
    const movements=await prisma.movement.findMany({include:{product:true,lot:true,supplier:true,user:{select:{id:true,name:true,email:true,role:true}}},orderBy:{id:"desc"}});
    res.json(movements);
  }catch(error){next(error);}
});

app.post("/api/movements/entry",auth,requireRole("ADMINISTRADOR","OPERARIO"),async(req,res,next)=>{
  try{
    const quantity=Number(req.body.quantity);
    if(!Number.isInteger(quantity)||quantity<=0) return res.status(400).json({message:"Cantidad inválida"});
    const lotId=Number(req.body.lotId);
    const lot=await prisma.lot.findUnique({where:{id:lotId}});
    if(!lot) return res.status(404).json({message:"Lote no encontrado"});
    let supplierId=null;
    if(req.body.supplier){
      let supplier=await prisma.supplier.findFirst({where:{name:req.body.supplier}});
      if(!supplier) supplier=await prisma.supplier.create({data:{name:req.body.supplier}});
      supplierId=supplier.id;
    }
    const result=await prisma.$transaction(async(tx)=>{
      const updatedLot=await tx.lot.update({where:{id:lot.id},data:{availableQuantity:{increment:quantity},status:"DISPONIBLE"}});
      const movement=await tx.movement.create({data:{
        type:"ENTRADA",productId:lot.productId,lotId:lot.id,quantity,
        date:req.body.date?new Date(req.body.date):new Date(),
        reason:"Entrada",supplierId,observations:req.body.observations||null,userId:req.user.id
      },include:{product:true,lot:true,supplier:true}});
      return {movement,lot:updatedLot};
    });
    res.status(201).json(result);
  }catch(error){next(error);}
});

app.post("/api/movements/exit",auth,requireRole("ADMINISTRADOR","OPERARIO"),async(req,res,next)=>{
  try{
    const quantity=Number(req.body.quantity);
    if(!Number.isInteger(quantity)||quantity<=0) return res.status(400).json({message:"Cantidad inválida"});
    const lotFilter=req.body.lotId?{id:Number(req.body.lotId)}:{productId:Number(req.body.productId)};
    const result=await prisma.$transaction(async(tx)=>{
      const candidates=await tx.lot.findMany({where:{...lotFilter,availableQuantity:{gt:0},expirationDate:{gt:new Date()}},orderBy:{expirationDate:"asc"}});
      let remaining=quantity;
      const movements=[];
      for(const lot of candidates){
        if(remaining<=0) break;
        const take=Math.min(lot.availableQuantity,remaining);
        const updated=await tx.lot.update({where:{id:lot.id},data:{availableQuantity:lot.availableQuantity-take,status:lot.availableQuantity-take===0?"AGOTADO":"DISPONIBLE"}});
        const movement=await tx.movement.create({data:{
          type:"SALIDA",productId:lot.productId,lotId:lot.id,quantity:take,
          date:req.body.date?new Date(req.body.date):new Date(),
          reason:req.body.reason||"Salida",destination:req.body.destination||null,
          observations:req.body.observations||null,userId:req.user.id
        },include:{product:true,lot:true}});
        movements.push({...movement,lot:updated}); remaining-=take;
      }
      if(remaining>0) throw Object.assign(new Error("Cantidad superior a la disponible o lote vencido"),{statusCode:400});
      return movements;
    });
    res.status(201).json({fefo:true,movements:result});
  }catch(error){
    if(error.statusCode===400) return res.status(400).json({message:error.message});
    next(error);
  }
});

app.get("/api/alerts",async(req,res,next)=>{
  try{
    const [lots,products]=await Promise.all([prisma.lot.findMany({include:{product:true}}),prisma.product.findMany({where:{active:true}})]);
    const now=new Date(),in30=new Date();in30.setDate(now.getDate()+30);
    const alerts=[];
    for(const lot of lots){
      const expiration=new Date(lot.expirationDate);
      if(expiration<now) alerts.push({type:"VENCIDO",severity:"critical",product:lot.product.name,lot:lot.code,quantity:lot.availableQuantity,expirationDate:lot.expirationDate});
      else if(expiration<=in30) alerts.push({type:"PROXIMO_A_VENCER",severity:"warning",product:lot.product.name,lot:lot.code,quantity:lot.availableQuantity,expirationDate:lot.expirationDate});
      if(lot.availableQuantity===0) alerts.push({type:"SIN_EXISTENCIAS",severity:"critical",product:lot.product.name,lot:lot.code,quantity:0,expirationDate:lot.expirationDate});
    }
    for(const product of products){
      const stock=lots.filter(l=>l.productId===product.id).reduce((sum,l)=>sum+l.availableQuantity,0);
      if(stock<product.minimumStock) alerts.push({type:"STOCK_BAJO",severity:"warning",product:product.name,lot:"-",quantity:stock,expirationDate:null});
    }
    res.json(alerts);
  }catch(error){next(error);}
});

app.get("/api/reports/inventory",async(req,res,next)=>{
  try{
    const products=await prisma.product.findMany({include:{lots:true,category:true},orderBy:{name:"asc"}});
    res.json(products.map(p=>({...p,category:p.category.name,stock:p.lots.reduce((sum,l)=>sum+l.availableQuantity,0),lots:p.lots.length,lotsDetail:p.lots})));
  }catch(error){next(error);}
});

app.get("/api/reports/movements",async(req,res,next)=>{
  try{
    const {from,to,type,productId}=req.query;
    const movements=await prisma.movement.findMany({
      where:{
        ...(from&&{date:{gte:new Date(from)}}),
        ...(to&&{date:{lte:new Date(`${to}T23:59:59.999Z`)}}),
        ...(type&&{type:type}),
        ...(productId&&{productId:Number(productId)})
      },
      include:{product:true,lot:true,supplier:true},
      orderBy:{date:"desc"}
    });
    res.json(movements);
  }catch(error){next(error);}
});

app.get("/api/users",auth,requireRole("ADMINISTRADOR"),async(req,res,next)=>{
  try{
    const users=await prisma.user.findMany({select:{id:true,name:true,email:true,role:true,active:true,createdAt:true},orderBy:{id:"asc"}});
    res.json(users);
  }catch(error){next(error);}
});

app.post("/api/users",auth,requireRole("ADMINISTRADOR"),async(req,res,next)=>{
  try{
    if(!req.body.email||!req.body.password||!req.body.role) return res.status(400).json({message:"Datos incompletos"});
    const user=await prisma.user.create({data:{
      name:req.body.name,email:req.body.email.toLowerCase(),passwordHash:bcrypt.hashSync(req.body.password,10),
      role:req.body.role,active:true
    },select:{id:true,name:true,email:true,role:true,active:true}});
    res.status(201).json(user);
  }catch(error){
    if(error.code==="P2002") return res.status(409).json({message:"El correo ya existe"});
    next(error);
  }
});

const openapiSpec=swaggerJsdoc({
  definition:{
    openapi:"3.0.0",
    info:{title:"Buena Leche - API de Inventario",version:"1.0.0",description:"API REST del sistema de inventarios con PostgreSQL"},
    servers:[{url:"http://localhost:3000"}],
    components:{securitySchemes:{bearerAuth:{type:"http",scheme:"bearer",bearerFormat:"JWT"}}}
  },
  apis:[]
});
app.use("/api-docs",swaggerUi.serve,swaggerUi.setup(openapiSpec));
app.use((error,req,res,next)=>{
  console.error(error);
  res.status(error.statusCode||500).json({message:"Error interno del servidor",detail:error.message});
});

module.exports={app,prisma};
