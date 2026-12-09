
const API = "/api/facturacion";

const token = sessionStorage.getItem("token");
const rolActual = (sessionStorage.getItem("rolUsuario") || "")
    .toUpperCase()
    .replace(/^ROLE_/, "")
    .trim();

let comprobantes = [];
let comprobanteSeleccionado = null;

// ELEMENTOS HTML
const tablaComprobantes = document.getElementById("tablaComprobantes");
const vistaComprobante = document.getElementById("vistaComprobante");
const mensajeFacturacion = document.getElementById("mensajeFacturacion");

const buscarComprobante = document.getElementById("buscarComprobante");

const totalComprobantes = document.getElementById("totalComprobantes");
const totalFacturado = document.getElementById("totalFacturado");

const btnActualizar = document.getElementById("btnActualizar");
const btnImprimir80 = document.getElementById("btnImprimir80");
const btnImprimirCarta = document.getElementById("btnImprimirCarta");

// VERIFICAR SESIÓN
if (!token) {
    window.location.href = "login.html";
}

if (token && !["ADMIN", "MESERO"].includes(rolActual)) {
    window.location.href =
        rolActual === "COCINA" ? "cocina.html" : "login.html";
}

// MOSTRAR USUARIO
document.getElementById("nombreUsuario").textContent =
    sessionStorage.getItem("nombreUsuario") || "Usuario";

document.getElementById("rolUsuario").textContent = rolActual || "Rol";

// FORMATO DE MONEDA
function formatoMoneda(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(Number(valor) || 0);
}

// FORMATO DE FECHA
function formatoFecha(fecha) {
    if (!fecha) return "No disponible";

    const fechaNormalizada = fecha.includes("T")
        ? fecha
        : fecha.replace(" ", "T");

    const date = new Date(fechaNormalizada);

    if (Number.isNaN(date.getTime())) {
        return "No disponible";
    }

    return date.toLocaleString("es-CO", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

// EVITAR INYECCIÓN DE HTML
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// PETICIONES AL BACKEND
async function peticionAPI(url) {

    const respuesta = await fetch(url, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    });

    let datos = null;

    try {
        datos = await respuesta.json();
    } catch {
        datos = null;
    }

    if (respuesta.status === 401) {
        cerrarSesion();
        throw new Error("Tu sesión ha expirado.");
    }

    if (respuesta.status === 403) {
        throw new Error("No tienes permisos para consultar facturación.");
    }

    if (!respuesta.ok) {
        throw new Error(
            datos?.message ||
            datos?.mensaje ||
            "No fue posible consultar la información."
        );
    }

    return datos;
}

// CARGAR HISTORIAL
async function cargarComprobantes() {

    mensajeFacturacion.textContent = "Cargando historial...";

    tablaComprobantes.innerHTML = `
        <tr>
            <td colspan="6">Consultando ventas...</td>
        </tr>
    `;

    try {

        const datos = await peticionAPI(API);

        comprobantes = Array.isArray(datos) ? datos : [];

        totalComprobantes.textContent = comprobantes.length;

        const total = comprobantes.reduce(
            (acumulado, venta) =>
                acumulado + (Number(venta.total) || 0),
            0
        );

        totalFacturado.textContent = formatoMoneda(total);

        renderizarTabla(comprobantes);

        mensajeFacturacion.textContent =
            comprobantes.length > 0
                ? `${comprobantes.length} comprobante(s) encontrado(s).`
                : "Todavía no hay ventas registradas.";

        // Si el comprobante seleccionado sigue en el historial,
        // mantenerlo visible.
        if (comprobanteSeleccionado) {

            const existe = comprobantes.some(
                venta => Number(venta.ventaId) ===
                    Number(comprobanteSeleccionado.ventaId)
            );

            if (existe) {
                await seleccionarComprobante(
                    comprobanteSeleccionado.ventaId
                );
            } else {
                limpiarVista();
            }
        }

    } catch (error) {

        console.error("Error al cargar facturación:", error);

        mensajeFacturacion.textContent = error.message;

        tablaComprobantes.innerHTML = `
            <tr>
                <td colspan="6">
                    ${escaparHTML(error.message)}
                </td>
            </tr>
        `;
    }
}

// DIBUJAR TABLA
function renderizarTabla(lista) {

    if (!lista.length) {

        tablaComprobantes.innerHTML = `
            <tr>
                <td colspan="6">
                    No se encontraron comprobantes.
                </td>
            </tr>
        `;

        return;
    }

    tablaComprobantes.innerHTML = lista.map(venta => `
        <tr>
            <td>#${escaparHTML(venta.ventaId)}</td>

            <td>#${escaparHTML(venta.pedidoId)}</td>

            <td>${escaparHTML(formatoFecha(venta.fechaVenta))}</td>

            <td>${escaparHTML(formatoMoneda(venta.total))}</td>

            <td>${escaparHTML(venta.metodoPago)}</td>

            <td>
                <button
                    class="btn-ver-comprobante"
                    data-venta-id="${Number(venta.ventaId)}">
                    Ver
                </button>
            </td>
        </tr>
    `).join("");
}

// SELECCIONAR COMPROBANTE
async function seleccionarComprobante(ventaId) {

    mensajeFacturacion.textContent =
        `Consultando comprobante #${ventaId}...`;

    try {

        const datos = await peticionAPI(
            `${API}/${encodeURIComponent(ventaId)}`
        );

        comprobanteSeleccionado = datos;

        renderizarComprobante(datos);

        btnImprimir80.disabled = false;
        btnImprimirCarta.disabled = false;

        mensajeFacturacion.textContent =
            `Comprobante #${datos.ventaId} seleccionado.`;

    } catch (error) {

        console.error("Error al consultar comprobante:", error);

        mensajeFacturacion.textContent = error.message;

        limpiarVista();
    }
}

// MOSTRAR COMPROBANTE
function renderizarComprobante(datos) {

    const cliente = datos.cliente
        ? datos.cliente.nombre
        : "Consumidor final";

    const detalles = Array.isArray(datos.detalles)
        ? datos.detalles
        : [];

    vistaComprobante.innerHTML = `

        <div class="comprobante-documento">

            <div class="comprobante-encabezado">
                <h2>DONDE ALFREDO</h2>
                <p>RESTAURANTE</p>
                <h3>COMPROBANTE DE VENTA</h3>
                <strong>VENTA #${escaparHTML(datos.ventaId)}</strong>
            </div>

            <div class="comprobante-separador"></div>

            <div class="comprobante-datos">
                <p>
                    <strong>Pedido:</strong>
                    #${escaparHTML(datos.pedidoId)}
                </p>

                <p>
                    <strong>Fecha:</strong>
                    ${escaparHTML(formatoFecha(datos.fechaVenta))}
                </p>

                <p>
                    <strong>Cliente:</strong>
                    ${escaparHTML(cliente)}
                </p>

                <p>
                    <strong>Tipo:</strong>
                    ${escaparHTML(datos.tipoCliente)}
                </p>

                <p>
                    <strong>Pago:</strong>
                    ${escaparHTML(datos.metodoPago)}
                </p>
            </div>

            <div class="comprobante-separador"></div>

            <table class="comprobante-tabla">

                <thead>
                    <tr>
                        <th>Producto</th>
                        <th>Cant.</th>
                        <th>Precio</th>
                        <th>Subtotal</th>
                    </tr>
                </thead>

                <tbody>
                    ${detalles.map(detalle => `
                        <tr>
                            <td>${escaparHTML(detalle.productoNombre)}</td>
                            <td>${escaparHTML(detalle.cantidad)}</td>
                            <td>${escaparHTML(formatoMoneda(detalle.precioUnitario))}</td>
                            <td>${escaparHTML(formatoMoneda(detalle.subtotal))}</td>
                        </tr>
                    `).join("")}
                </tbody>

            </table>

            <div class="comprobante-separador"></div>

            <div class="comprobante-total">
                <strong>TOTAL:</strong>
                <strong>${escaparHTML(formatoMoneda(datos.total))}</strong>
            </div>

            <div class="comprobante-pie">
                <p>Gracias por su visita.</p>
                <p>Tradición que se disfruta.</p>
                <small>
                    Comprobante interno de venta.
                    No constituye factura electrónica validada por la DIAN.
                </small>
            </div>

        </div>
    `;
}

// LIMPIAR VISTA
function limpiarVista() {

    comprobanteSeleccionado = null;

    vistaComprobante.innerHTML = `
        <div class="comprobante-vacio">
            <span>🧾</span>
            <h3>Sin comprobante seleccionado</h3>
            <p>Selecciona una venta del historial.</p>
        </div>
    `;

    btnImprimir80.disabled = true;
    btnImprimirCarta.disabled = true;
}

// BUSCAR
function filtrarComprobantes() {

    const texto = buscarComprobante.value.trim().toLowerCase();

    const filtrados = comprobantes.filter(venta =>

        String(venta.ventaId).includes(texto) ||
        String(venta.pedidoId).includes(texto)
    );

    renderizarTabla(filtrados);
}

// IMPRIMIR
function imprimirComprobante(tipo) {

    if (!comprobanteSeleccionado) {
        alert("Primero debes seleccionar un comprobante.");
        return;
    }

    const ventana = window.open("", "_blank");

    if (!ventana) {
        alert("El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes.");
        return;
    }

    const ancho = tipo === "80mm" ? "80mm" : "210mm";
    const clase = tipo === "80mm" ? "termica" : "carta";

    const contenido = vistaComprobante.innerHTML;

    ventana.document.open();

    ventana.document.write(`
        <!DOCTYPE html>
        <html lang="es">

        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">

            <title>Comprobante de venta #${escaparHTML(comprobanteSeleccionado.ventaId)}</title>

            <style>

                @page {
                    size: ${ancho}${tipo === "80mm" ? "auto" : "297mm"};
                    margin: ${tipo === "80mm" ? "3mm" : "12mm"};
                }

                * {
                    box-sizing: border-box;
                }

                body {
                    font-family: Arial, sans-serif;
                    color: #17201c;
                    margin: 0 auto;
                    background: white;
                }

                body.termica {
                    width: 74mm;
                    font-size: 10px;
                }

                body.carta {
                    width: 100%;
                    max-width: 186mm;
                    font-size: 13px;
                }

                .comprobante-documento {
                    width: 100%;
                    background: white;
                }

                .comprobante-encabezado {
                    text-align: center;
                    margin-bottom: 15px;
                }

                .comprobante-encabezado h2 {
                    font-size: 20px;
                    margin: 0 0 4px;
                }

                .comprobante-encabezado h3 {
                    font-size: 14px;
                    margin: 14px 0 8px;
                }

                .comprobante-encabezado p {
                    margin: 3px 0;
                }

                .comprobante-separador {
                    border-top: 1px dashed #777;
                    margin: 12px 0;
                }

                .comprobante-datos p {
                    margin: 5px 0;
                    overflow-wrap: anywhere;
                }

                .comprobante-tabla {
                    width: 100%;
                    border-collapse: collapse;
                    table-layout: fixed;
                }

                .comprobante-tabla th,
                .comprobante-tabla td {
                    padding: 6px 3px;
                    text-align: right;
                    overflow-wrap: anywhere;
                }

                .comprobante-tabla th:first-child,
                .comprobante-tabla td:first-child {
                    text-align: left;
                    width: 34%;
                }

                .comprobante-tabla th:nth-child(2),
                .comprobante-tabla td:nth-child(2) {
                    width: 10%;
                }

                .comprobante-tabla th:nth-child(3),
                .comprobante-tabla td:nth-child(3) {
                    width: 25%;
                }

                .comprobante-tabla th:nth-child(4),
                .comprobante-tabla td:nth-child(4) {
                    width: 31%;
                }

                .comprobante-total {
                    display: flex;
                    justify-content: space-between;
                    font-size: 16px;
                    margin-top: 15px;
                    gap: 10px;
                }

                .comprobante-pie {
                    text-align: center;
                    margin-top: 25px;
                }

                .comprobante-pie small {
                    display: block;
                    margin-top: 15px;
                    font-size: 9px;
                    line-height: 1.4;
                }

                @media print {
                    body {
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }
                }

            </style>

        </head>

        <body class="${clase}">

            ${contenido}

            <script>
                window.onload = function() {
                    window.focus();
                    window.print();
                };
            <\/script>

        </body>
        </html>
    `);

    ventana.document.close();
}

// EVENTOS
tablaComprobantes.addEventListener("click", event => {

    const boton = event.target.closest("[data-venta-id]");

    if (!boton) return;

    seleccionarComprobante(boton.dataset.ventaId);
});

buscarComprobante.addEventListener(
    "input",
    filtrarComprobantes
);

btnActualizar.addEventListener(
    "click",
    cargarComprobantes
);

btnImprimir80.addEventListener("click", () => {
    imprimirComprobante("80mm");
});

btnImprimirCarta.addEventListener("click", () => {
    imprimirComprobante("carta");
});

// CERRAR SESIÓN
function cerrarSesion() {

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nombreUsuario");
    sessionStorage.removeItem("correoUsuario");
    sessionStorage.removeItem("rolUsuario");

    window.location.href = "login.html";
}

// INICIAR MÓDULO
if (token && ["ADMIN", "MESERO"].includes(rolActual)) {
    cargarComprobantes();
}
