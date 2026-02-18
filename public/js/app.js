/* =====================================================
   POS MVP - Lógica Frontend
   Comunicación con API REST, gestión de UI y gráficos
   ===================================================== */

const API = '/api';
let cart = [];
let products = [];
let clients = [];
let chartVentas = null;
let chartProductos = null;

// ── UTILIDADES ──────────────────────────────────────

const $ = id => document.getElementById(id);
const fmt = n => '$' + Number(n).toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function request(path, options = {}) {
  try {
    const res = await fetch(API + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  } catch (e) {
    showToast('Error: ' + e.message, 'error');
    throw e;
  }
}

function showToast(msg, type = '') {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  setTimeout(() => t.className = 'toast', 3000);
}

function setLoading(id, loading) {
  const el = $(id);
  if (el) el.disabled = loading;
}

// ── RELOJ ────────────────────────────────────────────

function startClock() {
  const update = () => {
    $('clockDisplay').textContent = new Date().toLocaleString('es', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };
  update();
  setInterval(update, 1000);
}

// ── NAVEGACIÓN ───────────────────────────────────────

function initNav() {
  document.querySelectorAll('.nav-item').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const page = link.dataset.page;
      document.querySelectorAll('.nav-item').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
      $(`page-${page}`).classList.add('active');
      $('pageTitle').textContent = link.textContent.trim().replace(/^[^\w]+/, '').trim();
      onPageLoad(page);
      if (window.innerWidth < 768) $('sidebar').classList.remove('open');
    });
  });

  $('toggleSidebar').addEventListener('click', () => {
    const sidebar = $('sidebar');
    const main = document.querySelector('.main-content');
    if (window.innerWidth < 768) {
      sidebar.classList.toggle('open');
    } else {
      sidebar.classList.toggle('collapsed');
      main.classList.toggle('expanded');
    }
  });
}

function onPageLoad(page) {
  if (page === 'dashboard') loadDashboard();
  if (page === 'ventas') initVentaPage();
  if (page === 'inventario') loadInventario();
  if (page === 'clientes') loadClientes();
  if (page === 'reportes') initReportesPage();
}

// ── DASHBOARD ────────────────────────────────────────

async function loadDashboard() {
  try {
    const [stats, ventasDiarias, topProductos] = await Promise.all([
      request('/stats'),
      request('/stats/ventas-diarias'),
      request('/stats/top-productos')
    ]);

    $('statVentasHoy').textContent = fmt(stats.ventasHoy || 0);
    $('statNumVentasHoy').textContent = `${stats.numVentasHoy || 0} transacciones`;
    $('statVentasMes').textContent = fmt(stats.ventasMes || 0);
    $('statNumVentasMes').textContent = `${stats.numVentasMes || 0} transacciones`;
    $('statClientes').textContent = stats.totalClientes || 0;
    $('statProductos').textContent = stats.totalProductos || 0;
    $('statBajoStock').textContent = `${stats.productosBajoStock || 0} bajo stock`;

    renderChartVentas(ventasDiarias);
    renderChartProductos(topProductos);
  } catch (e) {
    console.error('Error cargando dashboard:', e);
  }
}

function renderChartVentas(data) {
  const ctx = $('chartVentasDiarias').getContext('2d');
  if (chartVentas) chartVentas.destroy();
  chartVentas = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(d => d.fecha),
      datasets: [{
        label: 'Ventas',
        data: data.map(d => d.total),
        backgroundColor: 'rgba(79, 70, 229, 0.7)',
        borderColor: 'rgba(79, 70, 229, 1)',
        borderWidth: 2,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { callback: v => '$' + v.toLocaleString() } }
      }
    }
  });
}

function renderChartProductos(data) {
  const ctx = $('chartTopProductos').getContext('2d');
  if (chartProductos) chartProductos.destroy();
  chartProductos = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: data.map(d => d.nombre),
      datasets: [{
        data: data.map(d => d.cantidad),
        backgroundColor: ['#4f46e5','#10b981','#f59e0b','#ef4444','#06b6d4'],
        borderWidth: 2
      }]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });
}

// ── VENTAS ───────────────────────────────────────────

async function initVentaPage() {
  try {
    const [prods, clientes] = await Promise.all([request('/productos'), request('/clientes')]);
    products = prods;
    clients = clientes;

    const sel = $('selectCliente');
    sel.innerHTML = '<option value="">-- Cliente Ocasional --</option>';
    clientes.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.nombre} (${c.email || 'sin email'})`;
      sel.appendChild(opt);
    });

    renderCart();
  } catch (e) {
    console.error('Error iniciando venta:', e);
  }

  $('searchProducto').addEventListener('input', debounce(searchProductos, 250));
  $('searchProducto').addEventListener('keydown', e => { if (e.key === 'Escape') closeSearch(); });

  document.querySelectorAll('.pay-method').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pay-method').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const method = btn.dataset.method;
      $('cambioGroup').style.display = method === 'efectivo' ? 'block' : 'none';
    });
  });

  $('montoRecibido').addEventListener('input', updateCambio);
  $('btnLimpiarCarrito').addEventListener('click', () => { cart = []; renderCart(); });
  $('btnProcesarVenta').addEventListener('click', procesarVenta);
  $('btnCerrarFactura').addEventListener('click', () => {
    $('modalFactura').style.display = 'none';
    cart = [];
    renderCart();
  });
}

function debounce(fn, delay) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

function searchProductos() {
  const q = $('searchProducto').value.trim().toLowerCase();
  const dropdown = $('searchResults');
  if (!q) { dropdown.classList.remove('visible'); return; }

  const matches = products.filter(p =>
    p.nombre.toLowerCase().includes(q) ||
    (p.codigo && p.codigo.toLowerCase().includes(q))
  ).slice(0, 8);

  if (!matches.length) { dropdown.classList.remove('visible'); return; }

  dropdown.innerHTML = matches.map(p => `
    <div class="search-item" data-id="${p.id}">
      <span>${p.nombre} <small style="color:var(--text-muted)">${p.codigo || ''}</small></span>
      <span class="search-item-price">${fmt(p.precio_venta)} <small>(${p.stock} uds)</small></span>
    </div>
  `).join('');

  dropdown.querySelectorAll('.search-item').forEach(item => {
    item.addEventListener('click', () => {
      const prod = products.find(p => p.id == item.dataset.id);
      if (prod) addToCart(prod);
      $('searchProducto').value = '';
      closeSearch();
    });
  });
  dropdown.classList.add('visible');
}

function closeSearch() { $('searchResults').classList.remove('visible'); }

document.addEventListener('click', e => {
  if (!e.target.closest('.search-bar')) closeSearch();
});

function addToCart(prod) {
  if (prod.stock <= 0) { showToast('Sin stock disponible', 'error'); return; }
  const existing = cart.find(i => i.id === prod.id);
  if (existing) {
    if (existing.cantidad >= prod.stock) { showToast('Stock insuficiente', 'error'); return; }
    existing.cantidad++;
  } else {
    cart.push({ id: prod.id, nombre: prod.nombre, precio: parseFloat(prod.precio_venta), cantidad: 1, stock: prod.stock });
  }
  renderCart();
  showToast(`${prod.nombre} agregado al carrito`, 'success');
}

function renderCart() {
  const tbody = $('cartBody');
  tbody.innerHTML = '';

  if (!cart.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px">Carrito vacío</td></tr>';
  } else {
    cart.forEach((item, i) => {
      const subtotal = item.precio * item.cantidad;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.nombre}</td>
        <td><input type="number" value="${item.cantidad}" min="1" max="${item.stock}" data-idx="${i}" class="qty-input"/></td>
        <td>${fmt(item.precio)}</td>
        <td>${fmt(subtotal)}</td>
        <td><button class="btn btn-danger btn-sm" data-remove="${i}">✕</button></td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.qty-input').forEach(inp => {
      inp.addEventListener('change', () => {
        const idx = parseInt(inp.dataset.idx);
        const val = parseInt(inp.value);
        if (val > 0 && val <= cart[idx].stock) cart[idx].cantidad = val;
        else inp.value = cart[idx].cantidad;
        renderCart();
      });
    });

    tbody.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        cart.splice(parseInt(btn.dataset.remove), 1);
        renderCart();
      });
    });
  }

  const subtotal = cart.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const iva = subtotal * 0.19;
  const total = subtotal + iva;

  $('subtotalDisplay').textContent = fmt(subtotal);
  $('ivaDisplay').textContent = fmt(iva);
  $('totalDisplay').textContent = fmt(total);
  $('btnProcesarVenta').disabled = cart.length === 0;
  updateCambio();
}

function updateCambio() {
  const total = cart.reduce((s, i) => s + i.precio * i.cantidad, 0) * 1.19;
  const recibido = parseFloat($('montoRecibido').value) || 0;
  const cambio = recibido - total;
  $('cambioDisplay').textContent = fmt(Math.max(cambio, 0));
  $('cambioDisplay').style.color = cambio < 0 ? 'var(--danger)' : 'var(--success)';
}

async function procesarVenta() {
  if (!cart.length) return;

  const metodo = document.querySelector('input[name="metodo"]:checked')?.value || 'efectivo';
  const clienteId = $('selectCliente').value || null;
  const items = cart.map(i => ({ producto_id: i.id, cantidad: i.cantidad, precio_unitario: i.precio }));

  setLoading('btnProcesarVenta', true);
  try {
    const venta = await request('/ventas', {
      method: 'POST',
      body: JSON.stringify({ cliente_id: clienteId, metodo_pago: metodo, items })
    });
    showToast('Venta procesada exitosamente', 'success');
    renderFactura(venta);
  } catch (e) {
    console.error('Error procesando venta:', e);
  }
  setLoading('btnProcesarVenta', false);
}

function renderFactura(venta) {
  const fecha = new Date(venta.fecha).toLocaleString('es');
  const items = venta.items.map(i => `
    <tr>
      <td>${i.nombre}</td>
      <td style="text-align:right">${i.cantidad}</td>
      <td style="text-align:right">${fmt(i.precio_unitario)}</td>
      <td style="text-align:right">${fmt(i.subtotal)}</td>
    </tr>
  `).join('');

  $('invoiceContent').innerHTML = `
    <div class="invoice-header">
      <h2>🛒 POS MVP</h2>
      <p>FACTURA DE VENTA</p>
      <p>N° ${venta.id} | ${fecha}</p>
      ${venta.cliente ? `<p>Cliente: ${venta.cliente}</p>` : '<p>Cliente: Ocasional</p>'}
      <p>Método de pago: ${venta.metodo_pago}</p>
    </div>
    <div class="invoice-items">
      <table width="100%">
        <tr style="border-bottom:1px dashed #ccc">
          <th align="left">Producto</th><th align="right">Cant</th>
          <th align="right">P.Unit</th><th align="right">Subtotal</th>
        </tr>
        ${items}
      </table>
    </div>
    <hr style="margin:10px 0;border:none;border-top:1px dashed #ccc"/>
    <p style="text-align:right">Subtotal: ${fmt(venta.subtotal)}</p>
    <p style="text-align:right">IVA 19%: ${fmt(venta.iva)}</p>
    <p style="text-align:right;font-weight:bold;font-size:1.1em">TOTAL: ${fmt(venta.total)}</p>
    <div class="invoice-footer"><p>¡Gracias por su compra!</p></div>
  `;
  $('modalFactura').style.display = 'flex';
}

// ── INVENTARIO ───────────────────────────────────────

async function loadInventario() {
  try {
    const prods = await request('/productos');
    products = prods;

    const categorias = [...new Set(prods.map(p => p.categoria).filter(Boolean))];
    const sel = $('filterCategoria');
    sel.innerHTML = '<option value="">Todas las categorías</option>';
    categorias.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c; opt.textContent = c;
      sel.appendChild(opt);
    });

    renderTablaInventario(prods);
  } catch (e) {
    console.error('Error cargando inventario:', e);
  }

  $('filterInventario').addEventListener('input', filterInventario);
  $('filterCategoria').addEventListener('change', filterInventario);
  $('btnNuevoProducto').addEventListener('click', () => openModalProducto());
  $('btnCancelarProducto').addEventListener('click', () => $('modalProducto').style.display = 'none');
  $('formProducto').addEventListener('submit', guardarProducto);
}

function filterInventario() {
  const q = $('filterInventario').value.toLowerCase();
  const cat = $('filterCategoria').value;
  const filtered = products.filter(p =>
    p.nombre.toLowerCase().includes(q) &&
    (!cat || p.categoria === cat)
  );
  renderTablaInventario(filtered);
}

function renderTablaInventario(prods) {
  $('inventarioBody').innerHTML = prods.map(p => {
    let badge, stockClass;
    if (p.stock <= 0) { badge = '<span class="badge badge-danger">Sin Stock</span>'; }
    else if (p.stock <= p.stock_minimo) { badge = '<span class="badge badge-warning">Bajo Stock</span>'; }
    else { badge = '<span class="badge badge-success">OK</span>'; }

    return `<tr>
      <td><code>${p.codigo || '-'}</code></td>
      <td>${p.nombre}</td>
      <td>${p.categoria || '-'}</td>
      <td>${fmt(p.precio_venta)}</td>
      <td>${p.stock}</td>
      <td>${badge}</td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="openModalProducto(${p.id})">✏️</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted)">Sin productos</td></tr>';
}

async function openModalProducto(id = null) {
  $('modalProducto').style.display = 'flex';
  $('formProducto').reset();
  if (id) {
    const p = products.find(x => x.id === id);
    if (p) {
      $('modalProductoTitle').textContent = 'Editar Producto';
      $('prodId').value = p.id;
      $('prodCodigo').value = p.codigo;
      $('prodNombre').value = p.nombre;
      $('prodCategoria').value = p.categoria;
      $('prodPrecio').value = p.precio_venta;
      $('prodStock').value = p.stock;
      $('prodStockMin').value = p.stock_minimo;
    }
  } else {
    $('modalProductoTitle').textContent = 'Nuevo Producto';
    $('prodId').value = '';
  }
}

async function guardarProducto(e) {
  e.preventDefault();
  const id = $('prodId').value;
  const data = {
    codigo: $('prodCodigo').value,
    nombre: $('prodNombre').value,
    categoria: $('prodCategoria').value,
    precio_venta: parseFloat($('prodPrecio').value),
    stock: parseInt($('prodStock').value),
    stock_minimo: parseInt($('prodStockMin').value)
  };
  try {
    if (id) {
      await request(`/productos/${id}`, { method: 'PUT', body: JSON.stringify(data) });
      showToast('Producto actualizado', 'success');
    } else {
      await request('/productos', { method: 'POST', body: JSON.stringify(data) });
      showToast('Producto creado', 'success');
    }
    $('modalProducto').style.display = 'none';
    loadInventario();
  } catch (e) {
    console.error('Error guardando producto:', e);
  }
}

// ── CLIENTES ─────────────────────────────────────────

async function loadClientes() {
  try {
    const clientes = await request('/clientes?withStats=true');
    clients = clientes;
    renderTablaClientes(clientes);
  } catch (e) {
    console.error('Error cargando clientes:', e);
  }

  $('btnNuevoCliente').addEventListener('click', () => openModalCliente());
  $('btnCancelarCliente').addEventListener('click', () => $('modalCliente').style.display = 'none');
  $('formCliente').addEventListener('submit', guardarCliente);
}

function renderTablaClientes(clientes) {
  $('clientesBody').innerHTML = clientes.map(c => `
    <tr>
      <td>${c.id}</td>
      <td><strong>${c.nombre}</strong></td>
      <td>${c.email || '-'}</td>
      <td>${c.telefono || '-'}</td>
      <td>${c.total_compras || 0}</td>
      <td>${fmt(c.total_gastado || 0)}</td>
      <td><button class="btn btn-secondary btn-sm" onclick="openModalCliente(${c.id})">✏️</button></td>
    </tr>
  `).join('') || '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted)">Sin clientes</td></tr>';
}

async function openModalCliente(id = null) {
  $('modalCliente').style.display = 'flex';
  $('formCliente').reset();
  if (id) {
    const c = clients.find(x => x.id === id);
    if (c) {
      $('modalClienteTitle').textContent = 'Editar Cliente';
      $('clienteId').value = c.id;
      $('clienteNombre').value = c.nombre;
      $('clienteEmail').value = c.email || '';
      $('clienteTelefono').value = c.telefono || '';
      $('clienteDireccion').value = c.direccion || '';
    }
  } else {
    $('modalClienteTitle').textContent = 'Nuevo Cliente';
    $('clienteId').value = '';
  }
}

async function guardarCliente(e) {
  e.preventDefault();
  const id = $('clienteId').value;
  const data = {
    nombre: $('clienteNombre').value,
    email: $('clienteEmail').value || null,
    telefono: $('clienteTelefono').value || null,
    direccion: $('clienteDireccion').value || null
  };
  try {
    if (id) {
      await request(`/clientes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
      showToast('Cliente actualizado', 'success');
    } else {
      await request('/clientes', { method: 'POST', body: JSON.stringify(data) });
      showToast('Cliente creado', 'success');
    }
    $('modalCliente').style.display = 'none';
    loadClientes();
  } catch (e) {
    console.error('Error guardando cliente:', e);
  }
}

// ── REPORTES ─────────────────────────────────────────

function initReportesPage() {
  const today = new Date().toISOString().split('T')[0];
  $('reportFecha').value = today;
  $('btnGenerarReporte').addEventListener('click', generarReporte);
}

async function generarReporte() {
  const tipo = $('reportTipo').value;
  const fecha = $('reportFecha').value;
  if (!fecha) { showToast('Selecciona una fecha', 'error'); return; }

  try {
    const data = await request(`/reportes?tipo=${tipo}&fecha=${fecha}`);
    renderReporte(data, tipo);
  } catch (e) {
    console.error('Error generando reporte:', e);
  }
}

function renderReporte(data, tipo) {
  $('reporteContent').innerHTML = `
    <div class="reporte-card">
      <h4>Total Ventas</h4>
      <div class="reporte-val">${fmt(data.totalVentas || 0)}</div>
    </div>
    <div class="reporte-card">
      <h4>Número de Transacciones</h4>
      <div class="reporte-val">${data.numTransacciones || 0}</div>
    </div>
    <div class="reporte-card">
      <h4>Ticket Promedio</h4>
      <div class="reporte-val">${fmt(data.ticketPromedio || 0)}</div>
    </div>
    <div class="reporte-card">
      <h4>IVA Generado</h4>
      <div class="reporte-val">${fmt(data.totalIva || 0)}</div>
    </div>
    <div class="reporte-card" style="grid-column:1/-1">
      <h4>Productos Más Vendidos</h4>
      <table class="data-table" style="margin-top:12px">
        <thead><tr><th>Producto</th><th>Cantidad</th><th>Total</th></tr></thead>
        <tbody>
          ${(data.topProductos || []).map(p => `
            <tr><td>${p.nombre}</td><td>${p.cantidad}</td><td>${fmt(p.total)}</td></tr>
          `).join('') || '<tr><td colspan="3" style="text-align:center;padding:16px">Sin datos</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

// ── INIT ─────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  startClock();
  initNav();
  loadDashboard();
});
