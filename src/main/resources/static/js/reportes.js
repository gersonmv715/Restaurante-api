
const API = "/api/reportes";

const token = sessionStorage.getItem("token");

const rolActual = (
    sessionStorage.getItem("rolUsuario") || ""
).toUpperCase().replace("ROLE_", "");

if (!token) {
    window.location.href = "login.html";
}

if (rolActual !== "ADMIN") {
    window.location.href = rolActual === "COCINA"
        ? "cocina.html"
        : "login.html";
}

const nombreUsuario = document.getElementById("nombreUsuario");
const rolUsuario = document.getElementById("rolUsuario");

nombreUsuario.textContent =
    sessionStorage.getItem("nombreUsuario") || "Administrador";

rolUsuario.textContent = rolActual;

const fechaInicio = document.getElementById("fechaInicio");
const fechaFin = document.getElementById("fechaFin");

const ingresosTotales = document.getElementById("ingresosTotales");
const cantidadVentas = document.getElementById("cantidadVentas");
const promedioVenta = document.getElementById("promedioVenta");

const mensajeReportes = document.getElementById("mensajeReportes");
const periodoConsultado = document.getElementById("periodoConsultado");
const estadoReporte = document.getElementById("estadoReporte");
const btnConsultar = document.getElementById("btnConsultar");

const tablaVentas = document.getElementById("tablaVentas");
const cantidadVentasTabla = document.getElementById("cantidadVentasTabla");

const tablaProductosMasVendidos =
    document.getElementById("tablaProductosMasVendidos");

const cantidadProductosTabla =
    document.getElementById("cantidadProductosTabla");

const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

const formatoFecha = new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short"
});

function fechaLocal(fecha) {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}

function mostrarMensaje(texto, tipo = "") {
    mensajeReportes.textContent = texto;
    mensajeReportes.className = `mensaje-reportes ${tipo}`;
}

async function consultarReportes() {

    const inicio = fechaInicio.value;
    const fin = fechaFin.value;

    if (!inicio || !fin) {
        mostrarMensaje("Selecciona ambas fechas.", "error");
        return;
    }

    if (inicio > fin) {
        mostrarMensaje(
            "La fecha inicial no puede ser posterior a la fecha final.",
            "error"
        );
        return;
    }

    btnConsultar.disabled = true;
    btnConsultar.textContent = "Consultando...";

    mostrarMensaje("Consultando información...");

    try {

        const parametros =
            `fechaInicio=${encodeURIComponent(inicio)}&fechaFin=${encodeURIComponent(fin)}`;

        const opciones = {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        };

        // Consultar los tres reportes.
        const [respuestaResumen, respuestaVentas, respuestaProductos] =
            await Promise.all([
                fetch(`${API}/resumen?${parametros}`, opciones),
                fetch(`${API}/ventas?${parametros}`, opciones),
                fetch(`${API}/productos-mas-vendidos?${parametros}`, opciones)
            ]);

        const respuestas = [
            respuestaResumen,
            respuestaVentas,
            respuestaProductos
        ];

        if (respuestas.some(r => r.status === 401)) {
            cerrarSesion();
            return;
        }

        if (respuestas.some(r => r.status === 403)) {
            throw new Error("No tienes permisos para consultar estos reportes.");
        }

        if (respuestas.some(r => !r.ok)) {
            throw new Error("No fue posible cargar todos los reportes.");
        }

        const [datosResumen, ventas, productos] = await Promise.all(
            respuestas.map(r => r.json())
        );

        // Indicadores.
        ingresosTotales.textContent =
            formatoMoneda.format(Number(datosResumen.ingresosTotales || 0));

        cantidadVentas.textContent =
            Number(datosResumen.cantidadVentas || 0).toLocaleString("es-CO");

        promedioVenta.textContent =
            formatoMoneda.format(Number(datosResumen.promedioVenta || 0));

        // Tablas.
        mostrarVentas(ventas);
        mostrarProductosMasVendidos(productos);

        periodoConsultado.textContent = `${inicio} al ${fin}`;
        estadoReporte.textContent = "Actualizado";

        mostrarMensaje(
            "Todos los reportes fueron consultados correctamente.",
            "exito"
        );

    } catch (error) {

        console.error("Error al consultar reportes:", error);

        mostrarMensaje(
            error.message || "Error al consultar los reportes.",
            "error"
        );

    } finally {

        btnConsultar.disabled = false;
        btnConsultar.textContent = "Consultar";
    }
}

function mostrarVentas(ventas) {

    tablaVentas.innerHTML = "";

    cantidadVentasTabla.textContent =
        `${ventas.length} ${ventas.length === 1 ? "registro" : "registros"}`;

    if (!ventas.length) {

        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 6;
        celda.textContent = "No hay ventas registradas en este período.";

        fila.appendChild(celda);
        tablaVentas.appendChild(fila);

        return;
    }

    ventas.forEach(venta => {

        const fila = document.createElement("tr");

        const valores = [
            `#${venta.id}`,
            `#${venta.pedidoId}`,
            venta.cliente || "Consumidor final",
            venta.metodoPago || "No especificado",
            formatoMoneda.format(Number(venta.total || 0)),
            venta.fechaVenta
                ? formatoFecha.format(new Date(venta.fechaVenta))
                : "Sin fecha"
        ];

        valores.forEach(valor => {

            const celda = document.createElement("td");
            celda.textContent = valor;

            fila.appendChild(celda);
        });

        tablaVentas.appendChild(fila);
    });
}

function mostrarProductosMasVendidos(productos) {

    tablaProductosMasVendidos.innerHTML = "";

    cantidadProductosTabla.textContent =
        `${productos.length} ${productos.length === 1 ? "producto" : "productos"}`;

    if (!productos.length) {

        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 4;
        celda.textContent = "No hay productos vendidos en este período.";

        fila.appendChild(celda);
        tablaProductosMasVendidos.appendChild(fila);

        return;
    }

    productos.forEach((producto, indice) => {

        const fila = document.createElement("tr");

        const valores = [
            `#${indice + 1}`,
            producto.nombre || "Sin nombre",
            Number(producto.cantidadVendida || 0).toLocaleString("es-CO"),
            formatoMoneda.format(Number(producto.ingresos || 0))
        ];

        valores.forEach(valor => {

            const celda = document.createElement("td");
            celda.textContent = valor;

            fila.appendChild(celda);
        });

        tablaProductosMasVendidos.appendChild(fila);
    });
}

function cerrarSesion() {

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nombreUsuario");
    sessionStorage.removeItem("correoUsuario");
    sessionStorage.removeItem("rolUsuario");

    window.location.href = "login.html";
}

btnConsultar.addEventListener("click", consultarReportes);

// Período inicial: mes actual.
const hoy = new Date();

const primerDiaMes = new Date(
    hoy.getFullYear(),
    hoy.getMonth(),
    1
);

fechaInicio.value = fechaLocal(primerDiaMes);
fechaFin.value = fechaLocal(hoy);

// Carga automática.
consultarReportes();
