require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

const categories = [
  "Leches", "Yogures", "Quesos", "Bebidas lácteas",
  "Cremas y mantequillas", "Derivados lácteos"
];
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
let products = catalog.map((p,i) => ({
  id:i+1, code:p[0], name:p[1], description:p[2], category:p[3],
  presentation:p[4], unit:p[5], minimumStock:p[6], active:true,
  createdAt:"2026-01-15T10:00:00.000Z"
}));
let lots = [
  {id:1,code:"L-2026-001",productId:1,productionDate:"2026-11-20",entryDate:"2026-11-21",expirationDate:"2026-12-12",initialQuantity:120,availableQuantity:78,temperature:4,location:"Cuarto frío",status:"DISPONIBLE"},
  {id:2,code:"L-2026-002",productId:4,productionDate:"2026-11-18",entryDate:"2026-11-19",expirationDate:"2026-12-05",initialQuantity:80,availableQuantity:18,temperature:5,location:"Zona de refrigeración",status:"DISPONIBLE"},
  {id:3,code:"L-2026-003",productId:7,productionDate:"2026-10-20",entryDate:"2026-10-22",expirationDate:"2026-11-22",initialQuantity:50,availableQuantity:10,temperature:4,location:"Cuarto frío",status:"DISPONIBLE"},
  {id:4,code:"L-2026-004",productId:10,productionDate:"2026-11-01",entryDate:"2026-11-02",expirationDate:"2026-12-28",initialQuantity:60,availableQuantity:0,temperature:5,location:"Zona de refrigeración",status:"AGOTADO"}
];
let movements = [
  {id:1,type:"ENTRADA",productId:1,lotId:1,quantity:120,date:"2026-11-21",reason:"Compra",destination:"Cuarto frío",observations:"Ingreso inicial"},
  {id:2,type:"SALIDA",productId:1,lotId:1,quantity:42,date:"2026-11-24",reason:"Despacho",destination:"Centro distribuidor Norte",observations:"Pedido BL-100"}
];
let users = [
  {id:1,name:"Santiago Garzón",email:"admin@buenaleche.com",passwordHash:bcrypt.hashSync("BuenaLeche2026!",10),role:"ADMINISTRADOR",active:true},
  {id:2,name:"Andrea Supervisora",email:"supervisor@buenaleche.com",passwordHash:bcrypt.hashSync("BuenaLeche2026!",10),role:"SUPERVISOR",active:true},
  {id:3,name:"Operario de inventario",email:"operario@buenaleche.com",passwordHash:bcrypt.hashSync("BuenaLeche2026!",10),role:"OPERARIO",active:true},
  {id:4,name:"Auditor interno",email:"auditor@buenaleche.com",passwordHash:bcrypt.hashSync("BuenaLeche2026!",10),role:"AUDITOR",active:true}
];

const permissions = {
  ADMINISTRADOR:["all"], SUPERVISOR:["read","alerts","reports"],
  OPERARIO:["read","entry","exit"], AUDITOR:["read","reports"]
};
const secret = process.env.JWT_SECRET || "desarrollo-buena-leche-2026";

function auth(req,res,next){
  const header=req.headers.authorization;
  if(!header?.startsWith("Bearer ")) return res.status(401).json({message:"Token requerido"});
  try{
    req.user=jwt.verify(header.slice(7),secret);
    next();
  }catch{return res.status(401).json({message:"Token inválido o vencido"});}
}
function can(role,...actions){
  return (req,res,next)=>{
    if(!permissions[role]?.includes("all") && actions.every(a=>!permissions[role]?.includes(a)))
      return res.status(403).json({message:"No tiene permisos para esta operación"});
    next();
  };
}
function withProductLot(items){
  return items.map(item=>({
    ...item,
    product:products.find(p=>p.id===item.productId),
    lot:lots.find(l=>l.id===item.lotId)
  }));
}

/** @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Autenticación]
 *     summary: Iniciar sesión
 */
app.post("/api/auth/login",(req,res)=>{
  const {email,password}=req.body;
  const user=users.find(u=>u.email===email?.toLowerCase());
  if(!user || !bcrypt.compareSync(password||"",user.passwordHash))
    return res.status(401).json({message:"Correo o contraseña incorrectos"});
  const token=jwt.sign({id:user.id,name:user.name,email:user.email,role:user.role},secret,{expiresIn:process.env.JWT_EXPIRES_IN||"8h"});
  res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role,permissions:permissions[user.role]}});
});

app.get("/api/health",(req,res)=>res.json({status:"ok",database:process.env.DATABASE_URL?"configured":"demo-memory"}));

app.get("/api/products",(req,res)=>{
  const {search,category}=req.query;
  let result=[...products];
  if(search) result=result.filter(p=>`${p.code} ${p.name}`.toLowerCase().includes(search.toLowerCase()));
  if(category) result=result.filter(p=>p.category===category);
  res.json(result);
});
app.post("/api/products",(req,res)=>{
  if(!req.body.code||!req.body.name) return res.status(400).json({message:"Código y nombre son obligatorios"});
  if(products.some(p=>p.code===req.body.code)) return res.status(409).json({message:"El código ya existe"});
  const product={id:Math.max(0,...products.map(p=>p.id))+1,...req.body,active:true,createdAt:new Date().toISOString()};
  products.push(product); res.status(201).json(product);
});
app.get("/api/products/:id",(req,res)=>{
  const product=products.find(p=>p.id===Number(req.params.id));
  return product?res.json(product):res.status(404).json({message:"Producto no encontrado"});
});
app.put("/api/products/:id",(req,res)=>{
  const i=products.findIndex(p=>p.id===Number(req.params.id));
  if(i<0) return res.status(404).json({message:"Producto no encontrado"});
  products[i]={...products[i],...req.body,id:products[i].id};
  res.json(products[i]);
});
app.delete("/api/products/:id",(req,res)=>{
  const i=products.findIndex(p=>p.id===Number(req.params.id));
  if(i<0) return res.status(404).json({message:"Producto no encontrado"});
  products.splice(i,1); res.status(204).send();
});

app.get("/api/lots",(req,res)=>{
  res.json(lots.map(l=>({...l,product:products.find(p=>p.id===l.productId)})));
});
app.post("/api/lots",(req,res)=>{
  const lot={id:Math.max(0,...lots.map(l=>l.id))+1,status:"DISPONIBLE",availableQuantity:Number(req.body.initialQuantity||0),...req.body};
  lots.push(lot); res.status(201).json(lot);
});
app.put("/api/lots/:id",(req,res)=>{
  const i=lots.findIndex(l=>l.id===Number(req.params.id));
  if(i<0) return res.status(404).json({message:"Lote no encontrado"});
  lots[i]={...lots[i],...req.body,id:lots[i].id};
  res.json(lots[i]);
});

app.get("/api/movements",(req,res)=>res.json(withProductLot(movements)));
app.post("/api/movements/entry",(req,res)=>{
  const {productId,lotId,quantity}=req.body;
  const lot=lots.find(l=>l.id===Number(lotId)||l.code===lotId);
  if(!lot) return res.status(404).json({message:"Lote no encontrado"});
  if(!Number.isInteger(Number(quantity))||Number(quantity)<=0) return res.status(400).json({message:"Cantidad inválida"});
  lot.availableQuantity+=Number(quantity);
  lot.status=lot.availableQuantity>0?"DISPONIBLE":"AGOTADO";
  const movement={id:Math.max(0,...movements.map(m=>m.id))+1,type:"ENTRADA",productId:Number(productId)||lot.productId,lotId:lot.id,quantity:Number(quantity),date:req.body.date||new Date().toISOString().slice(0,10),reason:"Entrada",supplier:req.body.supplier,observations:req.body.observations};
  movements.push(movement); res.status(201).json({...movement,lot});
});
app.post("/api/movements/exit",(req,res)=>{
  const quantity=Number(req.body.quantity);
  if(!Number.isInteger(quantity)||quantity<=0) return res.status(400).json({message:"Cantidad inválida"});
  let requested=req.body.lotId?lots.filter(l=>l.id===Number(req.body.lotId)||l.code===req.body.lotId):lots.filter(l=>l.productId===Number(req.body.productId));
  requested=requested.filter(l=>l.availableQuantity>0&&new Date(l.expirationDate)>=new Date()).sort((a,b)=>new Date(a.expirationDate)-new Date(b.expirationDate));
  let remaining=quantity;
  const selected=[];
  for(const lot of requested){
    if(remaining<=0) break;
    const take=Math.min(lot.availableQuantity,remaining);
    lot.availableQuantity-=take; remaining-=take;
    lot.status=lot.availableQuantity===0?"AGOTADO":"DISPONIBLE";
    const movement={id:Math.max(0,...movements.map(m=>m.id))+1,type:"SALIDA",productId:lot.productId,lotId:lot.id,quantity:take,date:req.body.date||new Date().toISOString().slice(0,10),reason:req.body.reason||"Salida",destination:req.body.destination,observations:req.body.observations};
    movements.push(movement); selected.push(movement);
  }
  if(remaining>0) return res.status(400).json({message:"Cantidad superior a la disponible o lote vencido"});
  res.status(201).json({fefo:true,movements:selected});
});

app.get("/api/alerts",(req,res)=>{
  const now=new Date(), in30=new Date(); in30.setDate(now.getDate()+30);
  const alerts=[];
  for(const lot of lots){
    const exp=new Date(lot.expirationDate);
    const product=products.find(p=>p.id===lot.productId);
    if(exp<now) alerts.push({type:"VENCIDO",severity:"critical",product:product?.name,lot:lot.code,quantity:lot.availableQuantity,expirationDate:lot.expirationDate});
    else if(exp<=in30) alerts.push({type:"PROXIMO_A_VENCER",severity:"warning",product:product?.name,lot:lot.code,quantity:lot.availableQuantity,expirationDate:lot.expirationDate});
    if(lot.availableQuantity===0) alerts.push({type:"SIN_EXISTENCIAS",severity:"critical",product:product?.name,lot:lot.code,quantity:0,expirationDate:lot.expirationDate});
  }
  for(const product of products){
    const stock=lots.filter(l=>l.productId===product.id).reduce((s,l)=>s+l.availableQuantity,0);
    if(stock<product.minimumStock) alerts.push({type:"STOCK_BAJO",severity:"warning",product:product.name,lot:"-",quantity:stock,expirationDate:null});
  }
  res.json(alerts);
});

app.get("/api/reports/inventory",(req,res)=>{
  const inventory=products.map(p=>{
    const lotsByProduct=lots.filter(l=>l.productId===p.id);
    return {...p,stock:lotsByProduct.reduce((s,l)=>s+l.availableQuantity,0),lots:lotsByProduct.length};
  });
  res.json(inventory);
});
app.get("/api/reports/movements",(req,res)=>{
  const {from,to,type,productId}=req.query;
  let result=withProductLot(movements);
  if(from) result=result.filter(m=>m.date>=from);
  if(to) result=result.filter(m=>m.date<=to);
  if(type) result=result.filter(m=>m.type===type);
  if(productId) result=result.filter(m=>m.productId===Number(productId));
  res.json(result);
});

app.get("/api/users",auth,(req,res)=>{
  if(req.user.role!== "ADMINISTRADOR") return res.status(403).json({message:"Solo administradores"});
  res.json(users.map(({passwordHash,...u})=>u));
});
app.post("/api/users",auth,(req,res)=>{
  if(req.user.role!== "ADMINISTRADOR") return res.status(403).json({message:"Solo administradores"});
  if(!req.body.email||!req.body.password||!req.body.role) return res.status(400).json({message:"Datos incompletos"});
  if(users.some(u=>u.email===req.body.email.toLowerCase())) return res.status(409).json({message:"El correo ya existe"});
  const user={id:Math.max(...users.map(u=>u.id))+1,name:req.body.name,email:req.body.email.toLowerCase(),passwordHash:bcrypt.hashSync(req.body.password,10),role:req.body.role,active:true};
  users.push(user); const {passwordHash,...safe}=user; res.status(201).json(safe);
});

const openapiSpec=swaggerJsdoc({
  definition:{
    openapi:"3.0.0",
    info:{title:"Buena Leche - API de Inventario",version:"1.0.0",description:"API REST del MVP de gestión de inventarios lácteos"},
    servers:[{url:"http://localhost:3000"}],
    components:{securitySchemes:{bearerAuth:{type:"http",scheme:"bearer",bearerFormat:"JWT"}}}
  },
  apis:[]
});
app.use("/api-docs",swaggerUi.serve,swaggerUi.setup(openapiSpec));
app.use((err,req,res,next)=>res.status(500).json({message:"Error interno del servidor",detail:err.message}));

module.exports={app,openapiSpec};
