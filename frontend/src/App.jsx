import { Component,useEffect,useReducer,useState } from "react";
import { BrowserRouter,NavLink,Navigate,Route,Routes,useLocation,useNavigate } from "react-router-dom";
import { AlertTriangle,BarChart3,Boxes,ChevronRight,LayoutDashboard,LogOut,Milk,PackagePlus,Search,ShoppingBasket,Truck,Users as UsersIcon } from "lucide-react";
import { BarChart,Bar,PieChart,Pie,Cell,ResponsiveContainer,XAxis,YAxis,Tooltip } from "recharts";
import api from "./services/api";
import { useAuth } from "./context/AuthContext";
import { initialInventoryState,inventoryReducer } from "./reducers/inventoryReducer";

function Brand({compact=false}){
  return <div className={`brand ${compact?"compact":""}`}><div className="brand-mark"><Milk size={compact?22:30}/></div><div><strong>BUENA LECHE</strong><small>Calidad y frescura en cada producto</small></div></div>;
}
function Protected({children,roles}){
  const {isAuthenticated,user}=useAuth();
  const location=useLocation();
  if(!isAuthenticated) return <Navigate to="/login" replace state={{from:location}} />;
  if(roles&&!roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}
function Login(){
  const [email,setEmail]=useState("admin@buenaleche.com");
  const [password,setPassword]=useState("BuenaLeche2026!");
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(false);
  const {login}=useAuth(); const navigate=useNavigate(),location=useLocation();
  async function submit(e){e.preventDefault();setLoading(true);setError("");try{await login(email,password);navigate(location.state?.from||"/dashboard",{replace:true});}catch(err){setError(err.response?.data?.message||"No fue posible iniciar sesión");}finally{setLoading(false);}}
  return <main className="login-page"><section className="login-story"><div className="story-overlay"/><div className="story-content"><Brand/><div><span className="eyebrow">GESTIÓN INTEGRAL</span><h1>La frescura de tu operación,<br/><b>bajo control.</b></h1><p>Inventario lácteo, trazabilidad de lotes y decisiones oportunas en un solo lugar.</p></div></div></section><section className="login-panel"><form className="login-card" onSubmit={submit}><span className="login-kicker">PORTAL ADMINISTRATIVO</span><h2>Bienvenido de nuevo</h2><p>Ingresa tus credenciales para continuar.</p>{error&&<div className="form-error"><AlertTriangle size={17}/>{error}</div>}<label>Correo electrónico<div className="input-wrap"><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="correo@buenaleche.com"/></div></label><label>Contraseña<div className="input-wrap"><input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/></div></label><button className="primary login-button" disabled={loading}>{loading?"Ingresando...":"Ingresar"}<ChevronRight size={18}/></button><div className="demo-credentials">Usuario demo: <b>{email}</b></div></form></section></main>;
}

const nav=[
  {path:"/dashboard",label:"Dashboard",icon:LayoutDashboard},
  {path:"/productos",label:"Productos",icon:ShoppingBasket},
  {path:"/lotes",label:"Lotes",icon:Boxes},
  {path:"/movimientos",label:"Movimientos",icon:Truck},
  {path:"/alertas",label:"Alertas",icon:AlertTriangle},
  {path:"/reportes",label:"Reportes",icon:BarChart3},
  {path:"/usuarios",label:"Usuarios",icon:UsersIcon,roles:["ADMINISTRADOR"]}
];
function Shell({title,subtitle,children}){
  const {user,logout}=useAuth(); const navigate=useNavigate();
  function exit(){logout();navigate("/login");}
  return <div className="app-shell"><aside className="sidebar"><Brand compact/><nav>{nav.filter(n=>!n.roles||n.roles.includes(user.role)).map(({path,label,icon:Icon})=> <NavLink key={path} to={path} className={({isActive})=>isActive?"active":""}><Icon size={19}/><span>{label}</span></NavLink>)}</nav><button className="logout" onClick={exit}><LogOut size={18}/>Cerrar sesión</button></aside><main className="main-area"><header className="topbar"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div><div className="profile"><div className="avatar">{user.name.split(" ").map(w=>w[0]).slice(0,2).join("")}</div><div><strong>{user.name}</strong><small>{user.role}</small></div></div></header><div className="content">{children}</div></main></div>;
}

function Dashboard(){
  const [inventory,setInventory]=useState([]),[alerts,setAlerts]=useState([]),[movements,setMovements]=useState([]);
  useEffect(()=>{Promise.all([api.get("/api/reports/inventory"),api.get("/api/alerts"),api.get("/api/movements")]).then(([a,b,c])=>{setInventory(a.data);setAlerts(b.data);setMovements(c.data.slice(-5).reverse());}).catch(()=>{});},[]);
  const total=inventory.reduce((s,p)=>s+p.stock,0),critical=alerts.filter(a=>a.severity==="critical").length;
  const chartData=inventory.slice(0,7).map(p=>({name:p.name.replace("Leche ",""),stock:p.stock}));
  return <Shell title="Dashboard" subtitle="Resumen general del inventario"><section className="kpis"><Kpi title="Existencias totales" value={total} icon={Boxes} tone="blue"/><Kpi title="Productos" value={inventory.length} icon={ShoppingBasket} tone="green"/><Kpi title="Alertas críticas" value={critical} icon={AlertTriangle} tone="red"/><Kpi title="Movimientos" value={movements.length} icon={Truck} tone="yellow"/></section><section className="grid-dashboard"><article className="card chart-card"><div className="card-head"><div><h2>Inventario por producto</h2><p>Existencias disponibles</p></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis/><Tooltip/><Bar dataKey="stock" fill="#1976d2" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></article><article className="card alerts-card"><div className="card-head"><div><h2>Alertas recientes</h2><p>Requieren atención</p></div><NavLink to="/alertas">Ver todas</NavLink></div>{alerts.slice(0,4).map((a,i)=><div className="alert-row" key={i}><span className={`severity ${a.severity}`}/><div><strong>{a.product}</strong><small>{a.type.replaceAll("_"," ").toLowerCase()}</small></div><b>{a.quantity}</b></div>)}</article></section><section className="card"><div className="card-head"><div><h2>Movimientos recientes</h2><p>Últimas entradas y salidas registradas</p></div></div><Table headers={["Tipo","Producto","Lote","Cantidad","Fecha"]}>{movements.map(m=><tr key={m.id}><td><span className={`pill ${m.type==="ENTRADA"?"green":"blue"}`}>{m.type}</span></td><td>{m.product?.name||"—"}</td><td>{m.lot?.code||"—"}</td><td>{m.quantity}</td><td>{m.date}</td></tr>)}</Table></section></Shell>;
}
function Kpi({title,value,icon:Icon,tone}){return <article className="kpi"><div className={`kpi-icon ${tone}`}><Icon size={23}/></div><div><p>{title}</p><strong>{value}</strong></div></article>}
function Table({headers,children}){return <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>}

function formatDate(value){
  if(!value) return "—";
  const date=new Date(value);
  if(Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("es-CO",{year:"numeric",month:"2-digit",day:"2-digit"});
}

class ModuleErrorBoundary extends Component{
  constructor(props){super(props);this.state={error:null};}
  static getDerivedStateFromError(error){return {error};}
  componentDidCatch(error){console.error("Error al renderizar el módulo:",error);}
  render(){
    if(this.state.error) return <div className="module-error"><h2>No fue posible mostrar este módulo</h2><p>{this.state.error.message||"Ocurrió un error inesperado."}</p><button className="primary" onClick={()=>window.location.reload()}>Recargar página</button></div>;
    return this.props.children;
  }
}

function Products(){
  const [state,dispatch]=useReducer(inventoryReducer,initialInventoryState),[form,setForm]=useState(null),[message,setMessage]=useState("");
  async function load(){dispatch({type:"LOADING"});try{const {data}=await api.get("/api/products",{params:{search:state.search,category:state.category}});dispatch({type:"LOADED",items:data});}catch(e){dispatch({type:"ERROR",error:"No fue posible cargar los productos"});}}
  useEffect(()=>{load()},[]);
  useEffect(()=>{
    if(state.search===""&&state.category==="") return;
    const id=setTimeout(load,250);
    return()=>clearTimeout(id);
  },[state.search,state.category]);
  async function save(e){e.preventDefault();const fd=new FormData(e.target);const body=Object.fromEntries(fd);body.minimumStock=Number(body.minimumStock);try{if(form?.id)await api.put(`/api/products/${form.id}`,body);else await api.post("/api/products",body);setForm(null);setMessage("Producto guardado correctamente");load();}catch(e){setMessage(e.response?.data?.message||"Error al guardar");}}
  async function remove(p){if(confirm(`¿Eliminar ${p.name}?`)){await api.delete(`/api/products/${p.id}`);load();}}
  return <Shell title="Productos" subtitle="Catálogo maestro de productos lácteos">
    <section className="toolbar">
      <div className="search"><Search size={18}/><input aria-label="Buscar productos" placeholder="Buscar por código o nombre" value={state.search} onChange={e=>dispatch({type:"SET_SEARCH",value:e.target.value})}/></div>
      <select value={state.category} onChange={e=>dispatch({type:"SET_CATEGORY",value:e.target.value})}>
        <option value="">Todas las categorías</option>
        {["Leches","Yogures","Quesos","Bebidas lácteas","Cremas y mantequillas","Derivados lácteos"].map(c=><option key={c}>{c}</option>)}
      </select>
      <button className="primary" onClick={()=>setForm({})}><PackagePlus size={17}/>Nuevo producto</button>
    </section>
    {message&&<div className="success">{message}</div>}
    {state.error&&<div className="form-error">{state.error}</div>}
    <section className="card">
      {state.loading&&<div className="empty-state">Cargando productos...</div>}
      {!state.loading&&state.items.length===0&&<div className="empty-state">No se encontraron productos con los filtros seleccionados.</div>}
      {!state.loading&&state.items.length>0&&<Table headers={["Código","Producto","Categoría","Presentación","Stock mínimo","Estado","Acciones"]}>{state.items.map(p=><tr key={p.id}><td><b>{p.code}</b></td><td>{p.name}</td><td>{p.category}</td><td>{p.presentation}</td><td>{p.minimumStock}</td><td><span className="pill green">{p.active?"Activo":"Inactivo"}</span></td><td><button className="text-button" onClick={()=>setForm(p)}>Editar</button><button className="text-button danger" onClick={()=>remove(p)}>Eliminar</button></td></tr>)}</Table>}
    </section>
    {form&&<div className="modal-backdrop" onMouseDown={()=>setForm(null)}><form className="modal" onSubmit={save} onMouseDown={e=>e.stopPropagation()}><div className="card-head"><h2>{form.id?"Editar":"Crear"} producto</h2><button type="button" className="icon-button" onClick={()=>setForm(null)}>×</button></div><div className="form-grid"><label>Código<input name="code" defaultValue={form.code||""} required/></label><label>Nombre<input name="name" defaultValue={form.name||""} required/></label><label>Descripción<input name="description" defaultValue={form.description||""}/></label><label>Categoría<select name="category" defaultValue={form.category||"Leches"}>{["Leches","Yogures","Quesos","Bebidas lácteas","Cremas y mantequillas","Derivados lácteos"].map(c=><option key={c}>{c}</option>)}</select></label><label>Presentación<input name="presentation" defaultValue={form.presentation||""}/></label><label>Unidad<input name="unit" defaultValue={form.unit||"Unidad"}/></label><label>Stock mínimo<input name="minimumStock" type="number" min="0" defaultValue={form.minimumStock||0}/></label></div><button className="primary">Guardar producto</button></form></div>}
  </Shell>;
}

function Lots(){
  const [lots,setLots]=useState([]),[products,setProducts]=useState([]),[form,setForm]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState("");
  async function load(){setLoading(true);setError("");try{const [l,p]=await Promise.all([api.get("/api/lots"),api.get("/api/products")]);setLots(l.data);setProducts(p.data);}catch(e){setError("No fue posible cargar los lotes.");}finally{setLoading(false);}}
  useEffect(()=>{load()},[]);
  async function save(e){e.preventDefault();const b=Object.fromEntries(new FormData(e.target));b.productId=Number(b.productId);b.initialQuantity=Number(b.initialQuantity);b.availableQuantity=b.initialQuantity;b.temperature=b.temperature?Number(b.temperature):null;try{await api.post("/api/lots",b);setForm(false);load();}catch(e){setError(e.response?.data?.message||"No fue posible guardar el lote.");}}
  return <Shell title="Lotes" subtitle="Trazabilidad por producción y vencimiento"><section className="toolbar"><div className="search"><Search size={18}/><input aria-label="Buscar lote" placeholder="Buscar lote"/></div><button className="primary" onClick={()=>setForm(true)}>Nuevo lote</button></section>{error&&<div className="form-error">{error}</div>}<section className="card">{loading?<div className="empty-state">Cargando lotes...</div>:lots.length===0?<div className="empty-state">No hay lotes registrados.</div>:<Table headers={["Código","Producto","Ingreso","Vencimiento","Disponible","Ubicación","Estado"]}>{lots.map(l=><tr key={l.id}><td><b>{l.code}</b></td><td>{l.product?.name}</td><td>{formatDate(l.entryDate)}</td><td>{formatDate(l.expirationDate)}</td><td>{l.availableQuantity}</td><td>{l.location}</td><td><span className={`pill ${l.status==="VENCIDO"||l.status==="AGOTADO"?"red":l.status==="DISPONIBLE"?"green":"yellow"}`}>{l.status}</span></td></tr>)}</Table>}</section>{form&&<div className="modal-backdrop" onMouseDown={()=>setForm(false)}><form className="modal" onSubmit={save} onMouseDown={e=>e.stopPropagation()}><h2>Registrar lote</h2><div className="form-grid"><label>Código<input name="code" required/></label><label>Producto<select name="productId">{products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label><label>Producción<input name="productionDate" type="date" required/></label><label>Ingreso<input name="entryDate" type="date" required/></label><label>Vencimiento<input name="expirationDate" type="date" required/></label><label>Cantidad<input name="initialQuantity" type="number" min="1" required/></label><label>Temperatura<input name="temperature" type="number" step="0.1"/></label><label>Ubicación<select name="location"><option>Cuarto frío</option><option>Zona de refrigeración</option><option>Área de almacenamiento</option><option>Zona de despacho</option></select></label></div><button className="primary">Guardar lote</button></form></div>}</Shell>;
}

function Movements(){
  const [products,setProducts]=useState([]),[lots,setLots]=useState([]),[items,setItems]=useState([]),[type,setType]=useState("ENTRADA"),[message,setMessage]=useState("");
  async function load(){const [p,l,m]=await Promise.all([api.get("/api/products"),api.get("/api/lots"),api.get("/api/movements")]);setProducts(p.data);setLots(l.data);setItems(m.data);}
  useEffect(()=>{load()},[]);
  async function submit(e){e.preventDefault();const b=Object.fromEntries(new FormData(e.target));b.quantity=Number(b.quantity);b.productId=Number(b.productId);b.lotId=Number(b.lotId);try{await api.post(type==="ENTRADA"?"/api/movements/entry":"/api/movements/exit",b);setMessage(type==="ENTRADA"?"Entrada registrada correctamente":"Salida FEFO registrada correctamente");load();}catch(e){setMessage(e.response?.data?.message||"Error en el movimiento");}}
  return <Shell title="Movimientos" subtitle="Entradas y salidas con control de existencias"><section className="movement-layout"><form className="card movement-form" onSubmit={submit}><h2>Registrar movimiento</h2><div className="segmented"><button type="button" className={type==="ENTRADA"?"active":""} onClick={()=>setType("ENTRADA")}>Entrada</button><button type="button" className={type==="SALIDA"?"active":""} onClick={()=>setType("SALIDA")}>Salida FEFO</button></div>{message&&<div className="success">{message}</div>}<label>Producto<select name="productId" required>{products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label><label>Lote<select name="lotId" required>{lots.map(l=><option value={l.id} key={l.id}>{l.code} — {l.availableQuantity} disponibles</option>)}</select></label><div className="form-grid"><label>Cantidad<input name="quantity" type="number" min="1" required/></label><label>Fecha<input name="date" type="date" defaultValue={new Date().toISOString().slice(0,10)}/></label></div><label>{type==="ENTRADA"?"Proveedor":"Motivo"}<input name={type==="ENTRADA"?"supplier":"reason"} placeholder={type==="ENTRADA"?"Nombre del proveedor":"Venta, traslado, merma..."}/></label><label>Observaciones<input name="observations" placeholder="Notas adicionales"/></label><button className="primary">Registrar {type.toLowerCase()}</button></form><section className="card movement-history"><div className="card-head"><h2>Historial reciente</h2></div><Table headers={["Tipo","Producto","Lote","Cantidad","Fecha"]}>{items.slice(-8).reverse().map(m=><tr key={m.id}><td><span className={`pill ${m.type==="ENTRADA"?"green":"blue"}`}>{m.type}</span></td><td>{m.product?.name}</td><td>{m.lot?.code}</td><td>{m.quantity}</td><td>{m.date}</td></tr>)}</Table></section></section></Shell>;
}

function Alerts(){
  const [alerts,setAlerts]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
  useEffect(()=>{setLoading(true);api.get("/api/alerts").then(r=>setAlerts(r.data)).catch(()=>setError("No fue posible cargar las alertas.")).finally(()=>setLoading(false));},[]);
  return <Shell title="Alertas" subtitle="Seguimiento preventivo de vencimientos y existencias"><section className="kpis"><Kpi title="Vencidos" value={alerts.filter(a=>a.type==="VENCIDO").length} icon={AlertTriangle} tone="red"/><Kpi title="Próximos a vencer" value={alerts.filter(a=>a.type==="PROXIMO_A_VENCER").length} icon={AlertTriangle} tone="yellow"/><Kpi title="Stock bajo" value={alerts.filter(a=>a.type==="STOCK_BAJO").length} icon={Boxes} tone="blue"/></section>{error&&<div className="form-error">{error}</div>}<section className="card">{loading?<div className="empty-state">Cargando alertas...</div>:alerts.length===0?<div className="empty-state">No hay alertas pendientes.</div>:<Table headers={["Indicador","Producto","Lote","Cantidad","Vencimiento"]}>{alerts.map((a,i)=><tr key={`${a.type}-${a.lot}-${i}`}><td><span className={`pill ${a.severity==="critical"?"red":"yellow"}`}>{a.type.replaceAll("_"," ")}</span></td><td>{a.product}</td><td>{a.lot}</td><td>{a.quantity}</td><td>{formatDate(a.expirationDate)}</td></tr>)}</Table>}</section></Shell>;
}
function Reports(){
  const [inventory,setInventory]=useState([]),[movements,setMovements]=useState([]),[from,setFrom]=useState(""),[to,setTo]=useState("");
  useEffect(()=>{Promise.all([api.get("/api/reports/inventory"),api.get("/api/reports/movements",{params:{from,to}})]).then(([a,b])=>{setInventory(a.data);setMovements(b.data);}).catch(()=>{});},[from,to]);
  function csv(){const rows=[["Fecha","Tipo","Producto","Lote","Cantidad"],...movements.map(m=>[m.date,m.type,m.product?.name||"",m.lot?.code||"",m.quantity])];const blob=new Blob([rows.map(r=>r.join(",")).join("\n")],{type:"text/csv"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="reporte-buena-leche.csv";a.click();}
  return <Shell title="Reportes" subtitle="Consultas operativas y exportación de datos"><section className="toolbar"><label>Desde<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>Hasta<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><button className="primary" onClick={csv}>Exportar CSV</button></section><section className="grid-reports"><article className="card"><h2>Existencias por producto</h2><Table headers={["Producto","Stock","Lotes"]}>{inventory.map(p=><tr key={p.id}><td>{p.name}</td><td><b>{p.stock}</b></td><td>{p.lots}</td></tr>)}</Table></article><article className="card"><h2>Movimientos filtrados</h2><Table headers={["Tipo","Producto","Cantidad","Fecha"]}>{movements.map(m=><tr key={m.id}><td>{m.type}</td><td>{m.product?.name}</td><td>{m.quantity}</td><td>{m.date}</td></tr>)}</Table></article></section></Shell>;
}
function Users(){
  const [users,setUsers]=useState([]),[form,setForm]=useState(false),[error,setError]=useState(""),[loading,setLoading]=useState(true);
  async function load(){setLoading(true);try{const r=await api.get("/api/users");setUsers(r.data);setError("");}catch(e){setError(e.response?.data?.message||"No fue posible cargar los usuarios.");}finally{setLoading(false);}}
  useEffect(()=>{load()},[]);
  async function save(e){e.preventEvent?.();e.preventDefault();const b=Object.fromEntries(new FormData(e.target));try{await api.post("/api/users",b);setForm(false);load();}catch(e){setError(e.response?.data?.message||"Error al crear usuario");}}
  return <Shell title="Usuarios" subtitle="Administración de accesos y roles"><section className="toolbar"><div/><button className="primary" onClick={()=>setForm(true)}>Nuevo usuario</button></section>{error&&<div className="form-error">{error}</div>}<section className="card">{loading?<div className="empty-state">Cargando usuarios...</div>:users.length===0?<div className="empty-state">No hay usuarios registrados.</div>:<Table headers={["Nombre","Correo","Rol","Estado"]}>{users.map(u=><tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td><span className="pill green">{u.active?"Activo":"Inactivo"}</span></td></tr>)}</Table>}</section>{form&&<div className="modal-backdrop" onMouseDown={()=>setForm(false)}><form className="modal" onSubmit={save} onMouseDown={e=>e.stopPropagation()}><h2>Crear usuario</h2><div className="form-grid"><label>Nombre<input name="name" required/></label><label>Correo<input name="email" type="email" required/></label><label>Contraseña<input name="password" type="password" required minLength="8"/></label><label>Rol<select name="role"><option>SUPERVISOR</option><option>OPERARIO</option><option>AUDITOR</option><option>ADMINISTRADOR</option></select></label></div><button className="primary">Crear usuario</button></form></div>}</Shell>;
}

export default function App(){
  return <BrowserRouter><ModuleErrorBoundary><Routes><Route path="/login" element={<Login/>}/><Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/><Route path="/productos" element={<Protected><Products/></Protected>}/><Route path="/lotes" element={<Protected><Lots/></Protected>}/><Route path="/movimientos" element={<Protected roles={["ADMINISTRADOR","OPERARIO"]}><Movements/></Protected>}/><Route path="/alertas" element={<Protected><Alerts/></Protected>}/><Route path="/reportes" element={<Protected roles={["ADMINISTRADOR","SUPERVISOR","AUDITOR"]}><Reports/></Protected>}/><Route path="/usuarios" element={<Protected roles={["ADMINISTRADOR"]}><Users/></Protected>}/><Route path="*" element={<Navigate to="/dashboard" replace/>}/></Routes></ModuleErrorBoundary></BrowserRouter>;
}
