
const API = "http://localhost:8081/api";

const token = sessionStorage.getItem("token");
const rolActual = (sessionStorage.getItem("rolUsuario") || "").toUpperCase();

let pedidos = [];
let clientes = [];
let ventas = [];

const $ = (id) => document.getElementById(id);

document.addEventListener("DOMContentLoaded", iniciar);

async function iniciar() {
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    if (!["ADMIN", "MESERO"].includes(rolActual)) {
        alert("No tienes permisos para acceder al módulo de ventas.");
        window.location.href = "login.html";
        return;
    }

    $("nombreUsuario").textContent =
        sessionStorage.getItem("nombreUsuario") || "Usuario";

    $("rolUsuario").textContent = rolActual;

    $("btnCerrarSesion").addEventListener("click", cerrarSesion);
    $("btnActualizar").addEventListener("click", cargarInformacion);
    $("pedidoSelect").addEventListener("change", mostrarResumenPedido);
    $("tipoCliente").addEventListener("change", cambiarTipoCliente);
    $("btnRegistrarVenta").addEventListener("click", registrarVenta);

    await cargarInformacion();
}

async function peticion(url, opciones = {}) {
    const respuesta = await fetch(`${API}${url}`, {
        ...opciones,
        headers: {
            "Authorization": `Bearer ${token}`,
            ...(opciones.body ? { "Content-Type": "application/json" } : {}),
            ...opciones.headers
        }
    });

    const texto = await respuesta.text();
    let datos = null;

    if (texto) {
        try {
            datos = JSON.parse(texto);
        } catch {
            datos = texto;
        }
    }

    if (!respuesta.ok) {
        const mensaje =
            datos?.message ||
            datos?.mensaje ||
            datos?.error ||
            (typeof datos === "string" ? datos : null) ||
            `Error HTTP ${respuesta.status}`;

        throw new Error(mensaje);
    }

    return datos;
}

async function cargarInformacion() {
    mostrarMensaje("", "");

    $("pedidoSelect").innerHTML =
        '<option value="">Cargando pedidos...</option>';

    try {
        const resultados = await Promise.all([
            peticion("/pedidos"),
            peticion("/clientes"),
            peticion("/ventas")
        ]);

        pedidos = Array.isArray(resultados[0]) ? resultados[0] : [];
        clientes = Array.isArray(resultados[1]) ? resultados[1] : [];
        ventas = Array.isArray(resultados[2]) ? resultados[2] : [];

        cargarPedidosDisponibles();
        cargarClientes();
        dibujarHistorial();
        mostrarResumenPedido();

    } catch (error) {
        $("pedidoSelect").innerHTML =
            '<option value="">No se pudo cargar la información</option>';

        mostrarMensaje(error.message, "error");
        console.error("Error cargando ventas:", error);
    }
}

function obtenerPedidoIdVenta(venta) {
    return Number(
        venta.pedido?.id ??
        venta.pedidoId ??
        venta.pedido_id ??
        0
    );
}

function cargarPedidosDisponibles() {
    const select = $("pedidoSelect");
    const idsVendidos = new Set(ventas.map(obtenerPedidoIdVenta));

    const disponibles = pedidos.filter(pedido =>
        ["LISTO", "PENDIENTE"].includes(
            (pedido.estado || "").toUpperCase()
        ) &&
        !idsVendidos.has(Number(pedido.id))
    );

    select.innerHTML = '<option value="">Seleccionar pedido</option>';

    disponibles.forEach(pedido => {
        const opcion = document.createElement("option");

        opcion.value = pedido.id;
        opcion.textContent =
            `Pedido #${pedido.id} - ${pedido.codigoMesa || "Sin mesa"} - ${formatoDinero(pedido.total)}`;

        select.appendChild(opcion);
    });

    const parametros = new URLSearchParams(window.location.search);
    const pedidoInicial = Number(parametros.get("pedidoId"));

    if (pedidoInicial && disponibles.some(p => Number(p.id) === pedidoInicial)) {
        select.value = String(pedidoInicial);
    }

    if (disponibles.length === 0) {
        select.innerHTML =
            '<option value="">No hay pedidos pendientes de cobro</option>';
    }
}

function cargarClientes() {
    const select = $("clienteSelect");

    select.innerHTML = '<option value="">Seleccionar cliente</option>';

    clientes.forEach(cliente => {
        const opcion = document.createElement("option");

        opcion.value = cliente.id;
        opcion.textContent =
            `${cliente.nombre} - ${cliente.numeroDocumento}`;

        select.appendChild(opcion);
    });
}

function mostrarResumenPedido() {
    const id = Number($("pedidoSelect").value);
    const pedido = pedidos.find(p => Number(p.id) === id);

    if (!pedido) {
        $("resumenPedido").textContent =
            "Selecciona un pedido para consultar su información.";

        $("totalCobrar").textContent = formatoDinero(0);
        return;
    }

    const resumen = $("resumenPedido");
    resumen.replaceChildren();

    agregarTexto(resumen, `Pedido #${pedido.id}`, true);
    agregarTexto(resumen, `Mesa: ${pedido.codigoMesa || "No especificada"}`);
    agregarTexto(resumen, `Zona: ${pedido.zonaMesa || "No especificada"}`);
    agregarTexto(resumen, `Mesero: ${pedido.nombreMesero || "No especificado"}`);

    const titulo = document.createElement("p");
    titulo.textContent = "Productos:";
    titulo.style.fontWeight = "bold";
    resumen.appendChild(titulo);

    (pedido.detalles || []).forEach(detalle => {
        agregarTexto(
            resumen,
            `${detalle.cantidad} x ${detalle.nombreProducto} - ${formatoDinero(detalle.subtotal)}`
        );
    });

    $("totalCobrar").textContent = formatoDinero(pedido.total);
}

function agregarTexto(contenedor, contenido, negrita = false) {
    const elemento = document.createElement("p");
    elemento.textContent = contenido;

    if (negrita) {
        elemento.style.fontWeight = "bold";
    }

    contenedor.appendChild(elemento);
}

function cambiarTipoCliente() {
    const registrado = $("tipoCliente").value === "REGISTRADO";

    $("contenedorCliente").classList.toggle("visible", registrado);
}

async function registrarVenta() {
    const pedidoId = Number($("pedidoSelect").value);
    const tipoCliente = $("tipoCliente").value;
    const clienteId = $("clienteSelect").value;
    const metodoPago = $("metodoPago").value;

    if (!pedidoId) {
        mostrarMensaje("Selecciona un pedido para cobrar.", "error");
        return;
    }

    if (tipoCliente === "REGISTRADO" && !clienteId) {
        mostrarMensaje("Selecciona un cliente registrado.", "error");
        return;
    }

    if (!metodoPago) {
        mostrarMensaje("Selecciona un método de pago.", "error");
        return;
    }

    const pedidoSeleccionado = pedidos.find(
        pedido => Number(pedido.id) === pedidoId
    );

    if (!pedidoSeleccionado) {
        mostrarMensaje("El pedido seleccionado ya no está disponible.", "error");
        return;
    }

    if (!["LISTO", "PENDIENTE"].includes(
        (pedidoSeleccionado.estado || "").toUpperCase()
    )) {
        mostrarMensaje("El pedido no está disponible para cobrar.", "error");
        return;
    }

    if (ventas.some(venta => obtenerPedidoIdVenta(venta) === pedidoId)) {
        mostrarMensaje("Este pedido ya tiene una venta registrada.", "error");
        await cargarInformacion();
        return;
    }

    const datos = {
        pedidoId,
        clienteId: tipoCliente === "REGISTRADO"
            ? Number(clienteId)
            : null,
        metodoPago
    };

    const boton = $("btnRegistrarVenta");
    boton.disabled = true;
    boton.textContent = "Registrando pago...";

    try {
        // El cobro se registra exclusivamente desde /api/ventas.
        // No se debe cambiar el estado mediante /api/pedidos/{id}/estado.
        await peticion("/ventas", {
            method: "POST",
            body: JSON.stringify(datos)
        });

        mostrarMensaje("¡Venta registrada correctamente!", "exito");

        $("pedidoSelect").value = "";
        $("tipoCliente").value = "CONSUMIDOR_FINAL";
        $("clienteSelect").value = "";
        $("metodoPago").value = "";

        cambiarTipoCliente();

        await cargarInformacion();

        window.history.replaceState(
            {},
            "",
            window.location.pathname
        );

    } catch (error) {
        mostrarMensaje(error.message, "error");
        console.error("Error registrando venta:", error);

        // Actualizar los datos por si la venta sí se guardó
        // pero hubo un problema al recibir la respuesta.
        await cargarInformacion();

    } finally {
        boton.disabled = false;
        boton.textContent = "Registrar pago";
    }
}

function dibujarHistorial() {
    const cuerpo = $("ventasBody");
    cuerpo.replaceChildren();

    if (ventas.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 6;
        celda.textContent = "Todavía no hay ventas registradas.";

        fila.appendChild(celda);
        cuerpo.appendChild(fila);

    } else {
        ventas.forEach(venta => {
            const fila = document.createElement("tr");

            const pedidoId = obtenerPedidoIdVenta(venta);
            const cliente = venta.cliente?.nombre || "Consumidor final";

            const valores = [
                `#${venta.id}`,
                pedidoId ? `#${pedidoId}` : "Sin pedido",
                cliente,
                venta.metodoPago || "No especificado",
                formatoDinero(venta.total),
                formatearFecha(venta.fechaVenta)
            ];

            valores.forEach(valor => {
                const celda = document.createElement("td");
                celda.textContent = valor;
                fila.appendChild(celda);
            });

            cuerpo.appendChild(fila);
        });
    }

    $("cantidadVentas").textContent = ventas.length;

    const acumulado = ventas.reduce(
        (suma, venta) => suma + Number(venta.total || 0),
        0
    );

    $("totalAcumulado").textContent = formatoDinero(acumulado);
}

function formatoDinero(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(Number(valor) || 0);
}

function formatearFecha(fecha) {
    if (!fecha) return "Sin fecha";

    const fechaValida = new Date(fecha);

    if (Number.isNaN(fechaValida.getTime())) {
        return String(fecha);
    }

    return fechaValida.toLocaleString("es-CO");
}

function mostrarMensaje(mensaje, tipo) {
    const elemento = $("mensajeVenta");

    elemento.textContent = mensaje;

    elemento.style.color =
        tipo === "error" ? "#c0392b" :
            tipo === "exito" ? "#0c604b" : "";
}

function cerrarSesion() {
    sessionStorage.clear();
    window.location.href = "login.html";
}
