from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import os

doc=Document()
sec=doc.sections[0]
sec.page_width=Cm(21.59); sec.page_height=Cm(27.94)
sec.top_margin=Cm(2.54); sec.bottom_margin=Cm(2.54); sec.left_margin=Cm(2.54); sec.right_margin=Cm(2.54)

styles=doc.styles
normal=styles["Normal"]
normal.font.name="Times New Roman"; normal.font.size=Pt(12)
normal._element.rPr.rFonts.set(qn("w:eastAsia"),"Times New Roman")
normal.paragraph_format.line_spacing=2
normal.paragraph_format.alignment=WD_ALIGN_PARAGRAPH.LEFT
normal.paragraph_format.first_line_indent=Cm(1.27)
normal.paragraph_format.space_after=Pt(0)

for name,size in [("Title",18),("Heading 1",14),("Heading 2",12),("Heading 3",12)]:
    s=styles[name]; s.font.name="Times New Roman"; s.font.size=Pt(size)
    s._element.rPr.rFonts.set(qn("w:eastAsia"),"Times New Roman")
    s.font.bold=True
    s.font.color.rgb=RGBColor(18,59,99)
    s.paragraph_format.line_spacing=2
    s.paragraph_format.first_line_indent=Cm(0)
    s.paragraph_format.space_before=Pt(12)
    s.paragraph_format.space_after=Pt(6)

def add_title(text):
    p=doc.add_paragraph(style="Heading 1"); p.alignment=WD_ALIGN_PARAGRAPH.LEFT
    p.add_run(text); return p
def add_heading(text):
    p=doc.add_paragraph(style="Heading 2"); p.add_run(text); return p
def add_text(text="",bold_prefix=None):
    p=doc.add_paragraph()
    if bold_prefix and text.startswith(bold_prefix):
        p.add_run(bold_prefix).bold=True; p.add_run(text[len(bold_prefix):])
    else:p.add_run(text)
    return p
def add_code(title,code):
    add_heading(title)
    p=doc.add_paragraph()
    p.paragraph_format.line_spacing=1
    p.paragraph_format.first_line_indent=Cm(0)
    r=p.add_run(code); r.font.name="Courier New"; r.font.size=Pt(8)
    p.paragraph_format.keep_together=True

def page_number(paragraph):
    paragraph.alignment=WD_ALIGN_PARAGRAPH.RIGHT
    run=paragraph.add_run()
    fldChar1=OxmlElement("w:fldChar"); fldChar1.set(qn("w:fldCharType"),"begin")
    instrText=OxmlElement("w:instrText"); instrText.set(qn("xml:space"),"preserve"); instrText.text="PAGE"
    fldChar2=OxmlElement("w:fldChar"); fldChar2.set(qn("w:fldCharType"),"end")
    run._r.append(fldChar1); run._r.append(instrText); run._r.append(fldChar2)

for section in doc.sections:
    footer=section.footer.paragraphs[0]; page_number(footer)

for _ in range(3): doc.add_paragraph("")
p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
r=p.add_run("Corporación Universitaria Iberoamericana"); r.bold=True; r.font.size=Pt(14)
p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
r=p.add_run("Asignatura: Desarrollo de Aplicaciones Web"); r.font.size=Pt(12)
for _ in range(4): doc.add_paragraph("")
p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
r=p.add_run("Desarrollo de una aplicación web para la gestión de inventarios de la empresa Buena Leche"); r.bold=True; r.font.size=Pt(16)
for _ in range(5): doc.add_paragraph("")
for line in ["Estudiantes:","Santiago Garzón Díaz.","Diana Toquica.","Lugar: Ubaté, Cundinamarca.","Año: 2026"]:
    p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent=Cm(0)
    p.add_run(line)
doc.add_page_break()

add_title("Introducción")
add_text("Las aplicaciones web permiten centralizar procesos y facilitar la consulta de información desde diferentes dispositivos. En el sector lácteo, una aplicación para inventarios reduce errores asociados al registro manual, mejora la trazabilidad de lotes y permite anticipar vencimientos y faltantes. Este trabajo continúa la propuesta desarrollada en la Actividad 02 y integra frontend, backend y persistencia en un producto mínimo viable.")
add_text("El sistema Buena Leche combina ReactJS para la interfaz, Axios para las comunicaciones HTTP, Express para la API REST y PostgreSQL con Prisma como base de datos real. JWT y roles permiten controlar el acceso, mientras que Swagger documenta los servicios disponibles. Las tecnologías restantes contempladas en la arquitectura original, como Kubernetes y mensajería orientada a eventos, se presentan como evolución futura y no como componentes desplegados en este MVP.")

add_title("Objetivos")
add_heading("Objetivo general")
add_text("Desarrollar una aplicación web funcional para gestionar los inventarios de productos lácteos de Buena Leche, integrando frontend, backend, autenticación por roles y una base de datos relacional.")
add_heading("Objetivos específicos")
for text in [
    "Diseñar una interfaz empresarial con identidad visual láctea.",
    "Implementar catálogos, lotes, entradas, salidas, alertas y reportes.",
    "Construir una API REST documentada con Swagger y protegida con JWT.",
    "Demostrar el uso real de Hooks, Context API, Axios y React Router.",
    "Preparar PostgreSQL, Prisma, Docker Compose y documentación de despliegue.",
    "Crear un documento académico y registrar resultados verificables de las pruebas."
]: add_text(text)

add_title("Marco conceptual")
concepts=[
("REST con Swagger","REST organiza operaciones sobre recursos mediante HTTP y respuestas con estados predecibles. Swagger/OpenAPI proporciona una descripción ejecutable de rutas, parámetros y modelos. En Buena Leche se utiliza /api/products, /api/lots y /api/movements/exit, entre otros."),
("ReactJS","ReactJS permite construir interfaces mediante componentes reutilizables y estado declarativo. El dashboard, las tablas y los formularios se organizaron como componentes para lograr consistencia visual."),
("Hooks","useState administra formularios y resultados locales; useEffect carga datos al montar módulos; useReducer controla filtros complejos; useContext comparte la sesión y los permisos."),
("Context API","AuthProvider mantiene el usuario, el token y los permisos. Los componentes consultan useAuth sin prop drilling, y Protected protege rutas según el rol."),
("Axios","Axios concentra la URL base, el token JWT y el tratamiento de errores. Todas las comunicaciones frontend-backend pasan por el mismo servicio."),
("Rutas y navegación","React Router DOM define /login, /dashboard, /productos, /lotes, /movimientos, /alertas, /reportes y /usuarios. Protected redirige usuarios no autenticados o sin permisos."),
("Despliegue","Docker Compose coordina PostgreSQL, backend y frontend. Vercel y Render pueden publicar frontend y backend respectivamente, sin afirmar una publicación real hasta contar con evidencia.")
]
for title,desc in concepts:
    add_heading(title)
    add_text(desc)

add_code("Fragmento real: servicio Axios","""const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000"
});
api.interceptors.request.use(config => {
  const token = localStorage.getItem("buena_leche_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});""")
add_code("Fragmento real: AuthContext","""const { user, token, login, logout } = useAuth();
async function login(email, password) {
  const { data } = await api.post("/api/auth/login", { email, password });
  localStorage.setItem("buena_leche_token", data.token);
  localStorage.setItem("buena_leche_user", JSON.stringify(data.user));
}""")
add_code("Fragmento real: useReducer","""export function inventoryReducer(state, action) {
  switch (action.type) {
    case "SET_SEARCH": return { ...state, search: action.value };
    case "SET_CATEGORY": return { ...state, category: action.value };
    case "LOADED": return { ...state, loading: false, items: action.items };
    default: return state;
  }
}""")
add_code("Fragmento real: ruta protegida","""function Protected({ children, roles }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role))
    return <Navigate to="/dashboard" replace />;
  return children;
}""")

add_title("Arquitectura")
add_text("Usuario → ReactJS → Axios → API REST Express → Servicios del backend → PostgreSQL.")
add_text("Swagger actúa como interfaz de documentación y prueba paralela a la API. La implementación actual sigue una organización modular en Express y componentes React. Como evolución futura se propone separar autenticación, inventario, alertas y reportes en microservicios; la mensajería orientada a eventos permitiría desacoplar vencimientos y movimientos. Bass, Clements y Kazman (2021) y Newman (2015) respaldan el análisis de estas alternativas arquitectónicas.")
table=doc.add_table(rows=2,cols=5); table.alignment=WD_TABLE_ALIGNMENT.CENTER
labels=["Usuario","ReactJS","Axios","Express / Servicios","PostgreSQL"]
for i,label in enumerate(labels):
    c=table.cell(0,i); c.text=label; c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
    tcPr=c._tc.get_or_add_tcPr()
    shd=OxmlElement("w:shd")
    shd.set(qn("w:fill"),"DDEBF7")
    tcPr.append(shd)
    table.cell(1,i).text="•" if i<4 else "Prisma"

add_title("Desarrollo de la aplicación")
screens=[
("Inicio de sesión","Pantalla con identidad visual, validación de campos, mensaje de error y selección de credenciales."),
("Dashboard","Indicadores de existencias, productos, alertas y movimientos, más gráficos y actividad reciente."),
("Productos","Catálogo con búsqueda, filtros, creación, edición y eliminación."),
("Lotes","Registro de código, fechas, cantidades, temperatura y ubicación."),
("Entradas","Actualización de disponibilidad y creación del movimiento correspondiente."),
("Salidas","Validación de cantidad, bloqueo de vencidos y distribución FEFO."),
("Alertas","Stock bajo, vencidos, próximos a vencer y lotes sin existencias."),
("Reportes","Filtros por fechas y movimientos, además de exportación CSV."),
("Usuarios","Administración de usuarios y permisos de Administrador.")
]
for title,desc in screens:
    add_heading(title); add_text(desc)
    evidence_names={
        "Inicio de sesión":"01-login.png","Dashboard":"02-dashboard.png",
        "Productos":"03-productos.png","Lotes":"04-lotes.png",
        "Entradas":"05-movimientos.png","Salidas":"05-movimientos.png",
        "Alertas":"06-alertas.png","Reportes":"07-reportes.png",
        "Usuarios":"08-usuarios.png"
    }
    image=os.path.join("docs","evidencias",evidence_names[title])
    if os.path.exists(image):
        p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.first_line_indent=Cm(0)
        p.add_run().add_picture(image,width=Cm(15))
        c=doc.add_paragraph("Figura. Captura real de "+title+".")
        c.alignment=WD_ALIGN_PARAGRAPH.CENTER
        c.paragraph_format.first_line_indent=Cm(0)
        c.runs[0].italic=True
    else:
        add_text("[CAPTURA PENDIENTE: "+title+"]")

add_title("Base de datos y backend")
add_text("El modelo Prisma define Users, Products, Categories, Lots, Movements, Suppliers y AuditLogs. Las relaciones conectan productos con categorías y lotes, y movimientos con productos, lotes, proveedores y usuarios.")
add_code("Configuración PostgreSQL con Prisma","""datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Lot {
  id                 Int       @id @default(autoincrement())
  code               String    @unique
  availableQuantity  Int
  expirationDate     DateTime
  location           String
}""")
add_text("Las operaciones FEFO priorizan lotes por fecha de vencimiento y excluyen vencidos. Las operaciones normales ya utilizan PostgreSQL real mediante Prisma ORM. El endpoint /api/health devolvió database: postgresql y connected: true después de reiniciar el backend.")

add_title("Seguridad y roles")
for role,access in [
("Administrador","Acceso completo, usuarios y configuración."),
("Supervisor","Consulta, alertas y reportes."),
("Operario","Entradas, salidas y consulta."),
("Auditor","Consulta de registros e historial sin modificaciones.")
]: add_text(role+": "+access)

add_title("Despliegue")
add_heading("Ejecución local")
add_text("Instalar dependencias con npm install en backend y frontend. Iniciar el backend en el puerto 3000 y el frontend en el puerto 5173. La documentación estará disponible en http://localhost:3000/api-docs.")
add_heading("Variables de entorno")
add_text("DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN y VITE_API_URL deben configurarse según el entorno. Los archivos .env nunca deben añadirse al repositorio.")
add_heading("PostgreSQL y Docker")
add_text("docker-compose.yml define PostgreSQL 17, backend y frontend. La migración y carga inicial se ejecutan con npx prisma migrate dev y npm run prisma:seed.")
add_heading("Publicación")
add_text("La opción propuesta es Vercel para el frontend y Render o Railway para el backend. Las URL públicas deben escribirse en las variables antes de publicar. No se afirma que exista una URL desplegada sin haberla publicado y comprobado.")

add_title("Pruebas y evidencia")
swagger_image=os.path.join("docs","evidencias","09-swagger.png")
if os.path.exists(swagger_image):
    p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent=Cm(0)
    p.add_run().add_picture(swagger_image,width=Cm(15))
    c=doc.add_paragraph("Figura. Captura real de Swagger.")
    c.alignment=WD_ALIGN_PARAGRAPH.CENTER
    c.paragraph_format.first_line_indent=Cm(0)
    c.runs[0].italic=True
tests=[
("Compilación del frontend","Aprobada","Vite construyó el proyecto sin errores. Persistió una advertencia de tamaño de chunk."),
("Backend iniciado","Aprobada","API disponible en http://localhost:3000."),
("Frontend iniciado","Aprobada","Aplicación disponible en http://localhost:5173."),
("Inicio de sesión","Aprobada","La credencial admin@buenaleche.com inició sesión y devolvió JWT."),
("Catálogo de productos","Aprobada","GET /api/products devolvió 13 productos."),
("Alertas","Aprobada","GET /api/alerts identificó vencidos, próximos a vencer y stock bajo."),
("Operación FEFO","Aprobada","La salida de prueba retiró 5 unidades del lote indicado."),
("Swagger","Aprobada","GET /api-docs/ respondió con HTTP 200."),
("PostgreSQL local","Aprobada","PostgreSQL 17 ejecutó las migraciones, cargó datos iniciales y conservó movimientos y existencias después del reinicio."),
("Docker Compose","Pendiente","Docker Desktop y el CLI quedaron instalados, pero el motor no respondió a docker info ni ejecutó el stack Compose.")
]
t=doc.add_table(rows=1,cols=3); t.alignment=WD_TABLE_ALIGNMENT.CENTER
for i,h in enumerate(["Prueba","Estado","Resultado"]): t.rows[0].cells[i].text=h
for row in tests:
    c=t.add_row().cells
    for i,v in enumerate(row): c[i].text=v

add_title("Conclusiones")
add_text("La integración entre ReactJS, Axios y Express permitió representar el flujo completo de autenticación e inventario. Los Hooks y Context API separaron responsabilidades y facilitaron el acceso a la sesión.")
add_text("La gestión FEFO mejora la trazabilidad y evita salidas de lotes vencidos. Las alertas y reportes proporcionan información operativa para decisiones tempranas.")
add_text("Swagger facilita probar y documentar la API. PostgreSQL y Prisma mantienen de forma persistente productos, lotes, usuarios y movimientos; la comprobación después de reiniciar el backend confirmó que las existencias continuaban disponibles.")

add_title("Bibliografía")
refs=[
"Bass, L., Clements, P., & Kazman, R. (2021). Software architecture in practice (4th ed.). Addison-Wesley.",
"Newman, S. (2015). Building microservices: Designing fine-grained systems. O'Reilly Media.",
"Richards, M. (2015). Software architecture patterns. O'Reilly Media.",
"Axios. (s. f.). Axios documentation. https://axios-http.com/docs/intro",
"Express. (s. f.). Express 5.x documentation. https://expressjs.com/",
"Docker. (s. f.). Docker documentation. https://docs.docker.com/",
"Node.js. (s. f.). Node.js documentation. https://nodejs.org/docs/latest/api/",
"PostgreSQL. (s. f.). PostgreSQL documentation. https://www.postgresql.org/docs/",
"Prisma. (s. f.). Prisma documentation. https://www.prisma.io/docs",
"React. (s. f.). React documentation. https://react.dev/",
"React Router. (s. f.). React Router documentation. https://reactrouter.com/",
"Swagger. (s. f.). OpenAPI specification. https://swagger.io/specification/",
"Swagger. (s. f.). Swagger UI. https://swagger.io/tools/swagger-ui/"
]
for r in refs:
    p=doc.add_paragraph(r)
    p.paragraph_format.first_line_indent=Cm(-1.27)
    p.paragraph_format.left_indent=Cm(1.27)

doc.save("Actividad_4_Desarrollo_Aplicacion_Web_Buena_Leche.docx")
