# POS MVP — Sistema de Punto de Venta
### Guía completa de arquitectura, despliegue y uso

---

## 📁 Estructura de Carpetas (Visual Studio Code)

```
pos-mvp/                            ← Raíz del proyecto (abrir en VS Code)
│
├── 📂 api/                         ← Backend Node.js / Express
│   └── index.js                    ← API REST principal (compatible Vercel)
│
├── 📂 public/                      ← Frontend estático
│   ├── index.html                  ← SPA (Single Page App) principal
│   ├── 📂 css/
│   │   └── styles.css              ← Estilos modernos + responsive
│   └── 📂 js/
│       └── app.js                  ← Lógica frontend (navegación, CRUD, gráficos)
│
├── 📂 src/main/java/com/pos/       ← Módulos Java (lógica de negocio)
│   └── 📂 services/
│       ├── SaleService.java        ← Cálculos financieros (subtotal, IVA, cambio)
│       ├── ReportService.java      ← Generación de reportes diario/mensual
│       └── InventoryService.java   ← Gestión de stock y alertas
│
├── 📂 scripts/                     ← Base de datos
│   ├── schema.sql                  ← DDL: tablas, índices, triggers
│   ├── seed.sql                    ← Datos de ejemplo (10 clientes, 20 productos, 10 ventas)
│   └── run-seed.js                 ← Runner Node.js para ejecutar seed automáticamente
│
├── .env.example                    ← Plantilla de variables de entorno
├── .gitignore
├── package.json                    ← Dependencias y scripts npm
├── vercel.json                     ← Configuración de despliegue en Vercel
└── README.md                       ← Esta documentación
```

---

## 🏗️ Arquitectura del Sistema

```
[Navegador / Usuario]
        │
        ▼ HTTP
[Frontend HTML5 + CSS3 + JS]
   (public/index.html + app.js)
        │
        ▼ fetch('/api/...')
[Backend Express API]
   (api/index.js)
        │
        ├── Lógica de negocio integrada (equivalente a servicios Java)
        │       SaleService  → cálculo IVA, totales, cambio
        │       ReportService → estadísticas diarias/mensuales
        │       InventoryService → validación de stock
        │
        ▼ pg (node-postgres)
[Neon PostgreSQL]
   Cloud Database
   ├── clientes
   ├── productos
   ├── ventas
   └── detalle_ventas
```

### Integración Java ↔ Node.js

Las clases Java (`SaleService`, `ReportService`, `InventoryService`) contienen
la lógica de negocio canónica. Para el MVP en Vercel, esta lógica está
reimplementada directamente en `api/index.js` (más eficiente para serverless).

**Para desplegar Java como microservicio independiente:**
```bash
# Compilar y empaquetar el servicio Java
mvn package -f pom.xml

# Levantar como servidor Spring Boot en puerto 8080
java -jar target/pos-java-service.jar

# El backend Node.js lo invoca así:
# POST http://localhost:8080/api/calculate-sale
# Body: { items: [...], ivaRate: 0.19 }
```

---

## 📋 Requerimientos MVP

### Funcionales
| # | Funcionalidad | Estado |
|---|---------------|--------|
| 1 | Registrar ventas con múltiples productos | ✅ |
| 2 | Generar factura simple por venta | ✅ |
| 3 | Reporte diario (ventas, IVA, ticket promedio) | ✅ |
| 4 | Reporte mensual con top productos | ✅ |
| 5 | Gestión de clientes frecuentes (CRUD) | ✅ |
| 6 | Integración con inventario (stock en tiempo real) | ✅ |
| 7 | Gráficos estadísticos (barras y dona) | ✅ |
| 8 | Dashboard con KPIs en tiempo real | ✅ |

### Técnicos
- **Frontend:** HTML5, CSS3, JavaScript vanilla (sin frameworks)
- **Backend:** Node.js 18+ / Express 4
- **Lógica de negocio:** Java 11+ (servicios independientes documentados)
- **Base de datos:** PostgreSQL 15 en Neon (cloud)
- **Despliegue:** Vercel (serverless)
- **Gráficos:** Chart.js (CDN)

---

## 🗄️ Esquema de Base de Datos

```sql
clientes          productos          ventas              detalle_ventas
─────────         ──────────         ──────              ──────────────
id PK             id PK              id PK               id PK
nombre            codigo             cliente_id FK → clientes
email             nombre             subtotal            venta_id FK → ventas
telefono          categoria          iva                 producto_id FK → productos
direccion         precio_venta       total               cantidad
activo            precio_costo       metodo_pago         precio_unitario
created_at        stock              estado              subtotal
updated_at        stock_minimo       notas               created_at
                  activo             fecha
                  created_at         created_at
                  updated_at
```

---

## 🚀 Guía de Despliegue en Vercel + Neon

### Paso 1: Crear base de datos en Neon

1. Ve a **https://console.neon.tech** y crea una cuenta gratuita
2. Crea un nuevo proyecto: `pos-mvp`
3. Ve a **Connection Details** y copia la **Connection string**
   - Formato: `postgresql://user:pass@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require`
4. Abre el **SQL Editor** de Neon y ejecuta en orden:
   ```
   1. Contenido de scripts/schema.sql   (crea las tablas)
   2. Contenido de scripts/seed.sql     (inserta datos de ejemplo)
   ```

### Paso 2: Desplegar en Vercel

**Opción A – Desde GitHub (recomendado):**
```bash
# 1. Crear repositorio en GitHub y subir el proyecto
git init && git add . && git commit -m "POS MVP inicial"
git remote add origin https://github.com/tu-usuario/pos-mvp.git
git push -u origin main

# 2. En https://vercel.com/new → importar repositorio pos-mvp
# 3. En "Environment Variables" agregar:
#    Nombre: DATABASE_URL
#    Valor:  postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require
# 4. Click "Deploy"
```

**Opción B – CLI de Vercel:**
```bash
npm install -g vercel
vercel login
cd pos-mvp
vercel --prod
# Cuando pregunte por variables de entorno, ingresar DATABASE_URL
```

### Paso 3: Ejecutar seed localmente (opcional)

```bash
# 1. Copiar y configurar .env
cp .env.example .env
# Editar .env y pegar tu DATABASE_URL de Neon

# 2. Instalar dependencias
npm install

# 3. Ejecutar seed
npm run seed

# 4. Probar localmente
npm run dev
# Abrir: http://localhost:3000
```

---

## 🔌 API REST — Endpoints Documentados

### Estadísticas
```
GET  /api/health                     → Estado de salud y conexión DB
GET  /api/stats                      → KPIs del dashboard
GET  /api/stats/ventas-diarias       → Ventas últimos 7 días (para gráfico barras)
GET  /api/stats/top-productos        → Top 5 productos (para gráfico dona)
```

### Productos / Inventario
```
GET    /api/productos                → Lista todos los productos activos
GET    /api/productos/:id            → Obtiene un producto por ID
POST   /api/productos                → Crea nuevo producto
       Body: { codigo, nombre, categoria, precio_venta, stock, stock_minimo }
PUT    /api/productos/:id            → Actualiza producto existente
DELETE /api/productos/:id            → Desactiva producto (soft delete)
```

### Clientes
```
GET    /api/clientes                 → Lista clientes
GET    /api/clientes?withStats=true  → Lista con total de compras y gasto
POST   /api/clientes                 → Crea cliente
       Body: { nombre, email, telefono, direccion }
PUT    /api/clientes/:id             → Actualiza cliente
```

### Ventas
```
GET  /api/ventas                     → Lista ventas recientes (últimas 50)
GET  /api/ventas?limit=100           → Lista ventas con límite personalizado
POST /api/ventas                     → Procesa nueva venta (transacción atómica)
     Body: {
       cliente_id: 1,          // null para cliente ocasional
       metodo_pago: "efectivo", // efectivo | tarjeta | transferencia
       items: [
         { producto_id: 1, cantidad: 2, precio_unitario: 89900 }
       ]
     }
     Response: {
       id, fecha, cliente, metodo_pago,
       subtotal, iva, total,
       items: [{ nombre, cantidad, precio_unitario, subtotal }]
     }
```

### Reportes
```
GET /api/reportes?tipo=diario&fecha=2025-01-15
GET /api/reportes?tipo=mensual&fecha=2025-01-15
    Response: {
      tipo, fecha,
      totalVentas, totalIva, subtotal,
      numTransacciones, ticketPromedio,
      topProductos: [{ nombre, cantidad, total }]
    }
```

---

## ☕ Clases Java — Descripción y Uso

### SaleService.java
**Responsabilidad:** Cálculos financieros de ventas

```java
SaleService service = new SaleService();

// Calcular totales de una venta
List<SaleItem> items = Arrays.asList(
    new SaleItem(1, 2, new BigDecimal("89900")),
    new SaleItem(2, 1, new BigDecimal("15900"))
);
SaleSummary resumen = service.calculateTotals(items);
// resumen.getSubtotal() → 195700.00
// resumen.getIva()      → 37183.00
// resumen.getTotal()    → 232883.00

// Calcular cambio
BigDecimal cambio = service.calculateChange(resumen.getTotal(), new BigDecimal("250000"));
// cambio → 17117.00

// Aplicar descuento
BigDecimal precioConDescuento = service.applyDiscount(new BigDecimal("89900"), 10.0);
// precioConDescuento → 80910.00

// Generar número de factura
String numFactura = service.generateInvoiceNumber(42);
// numFactura → "F-20250115-0042"
```

### ReportService.java
**Responsabilidad:** Generación de reportes estadísticos

```java
ReportService rs = new ReportService();

// Reporte diario
List<SaleRecord> ventasHoy = obtenerVentasDeLaBD(LocalDate.now());
DailyReport reporte = rs.generateDailyReport(ventasHoy, LocalDate.now());
System.out.println("Total: " + reporte.getTotalVentas());
System.out.println("Ticket promedio: " + reporte.getTicketPromedio());

// Reporte mensual
List<SaleRecord> ventasMes = obtenerVentasDelMes(2025, 1);
MonthlyReport mensual = rs.generateMonthlyReport(ventasMes, 2025, 1);
System.out.println("Mejor día del mes: " + mensual.getMejorDia());
```

### InventoryService.java
**Responsabilidad:** Gestión de stock y alertas

```java
InventoryService inv = new InventoryService();

// Verificar stock antes de procesar venta
Map<Integer, Integer> solicitado = Map.of(1, 3, 2, 5);
Map<Integer, Integer> stockActual = obtenerStockDeBD();
List<StockAlert> alertas = inv.checkStockAvailability(solicitado, stockActual);

if (!alertas.isEmpty()) {
    alertas.forEach(a -> System.out.println("Sin stock: producto " + a.getProductId()));
}

// Obtener productos que necesitan reposición
List<ProductStock> productos = obtenerProductosDeBD();
List<StockAlert> bajoStock = inv.getLowStockAlerts(productos);
```

---

## 📊 Datos de Ejemplo Incluidos en el Seed

| Categoría | Cantidad |
|-----------|----------|
| Clientes registrados | 10 |
| Productos (4 categorías) | 20 |
| Ventas de ejemplo | 10 |
| Detalle de ítems vendidos | ~20 |

**Categorías de productos:** Electrónicos, Papelería, Hogar, Alimentos

**Ventas incluyen:**
- Ventas de los últimos 13 días (para poblar el gráfico de 7 días)
- Métodos de pago variados (efectivo, tarjeta, transferencia)
- 1 venta de cliente ocasional (sin cliente registrado)
- Stock actualizado automáticamente tras el seed

---

## 🧩 Funcionalidades por Módulo UI

| Módulo | Funciones |
|--------|-----------|
| **Dashboard** | KPIs en tiempo real, gráfico barras (ventas 7 días), gráfico dona (top productos) |
| **Nueva Venta** | Búsqueda de productos, carrito interactivo, selección cliente, 3 métodos de pago, cálculo de cambio, factura imprimible |
| **Inventario** | Tabla de productos, filtro por nombre/categoría, badges de estado stock, CRUD completo |
| **Clientes** | Lista con estadísticas de compras, CRUD completo |
| **Reportes** | Reporte diario o mensual por fecha, top 10 productos, métricas financieras |

---

## ⚙️ Variables de Entorno

| Variable | Requerida | Descripción |
|----------|-----------|-------------|
| `DATABASE_URL` | ✅ Sí | Connection string de Neon PostgreSQL |
| `PORT` | No | Puerto local (default: 3000) |
| `NODE_ENV` | No | `production` en Vercel (activa SSL) |
