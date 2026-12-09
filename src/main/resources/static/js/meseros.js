
const API = "http://localhost:8081/api";

const token = sessionStorage.getItem("token");
const rolActual = (sessionStorage.getItem("rolUsuario") || "").toUpperCase();

let carrito = [];
let pedidos = [];
let mesas = [];
let productos = [];

const $ = (id) => document.getElementById(id);

// VALIDAR SESIÓN Y ROL
if (!token) {
    window.location.href = "login.html";
}

if (token && rolActual !== "MESERO") {
    window.location.href = "index.html";
}

// INFORMACIÓN DEL USUARIO
if ($("nombreUsuario")) {
    $("nombreUsuario").textContent =
        sessionStorage.getItem("nombreUsuario") || "Mesero";
}

if ($("rolUsuario")) {
    $("rolUsuario").textContent = rolActual;
}

// CERRAR SESIÓN
$("btnCerrarSesion")?.addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "login.html";
});

// PETICIONES AL BACKEND
async function peticion(endpoint, opciones = {}) {
    const respuesta = await fetch(`${API}${endpoint}`, {
        ...opciones,
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
            ...opciones.headers
        }
    });

    if (respuesta.status === 401) {
        sessionStorage.clear();
        window.location.href = "login.html";
        throw new Error("La sesión ha expirado.");
    }

    if (respuesta.status === 403) {
        throw new Error("No tienes permisos para realizar esta acción.");
    }

    if (!respuesta.ok) {
        const texto = await respuesta.text();
        throw new Error(texto || `Error HTTP ${respuesta.status}`);
    }

    if (respuesta.status === 204) {
        return null;
    }

    return respuesta.json();
}

// MENSAJES
function mostrarMensaje(elemento, mensaje, error = false) {
    if (!$(elemento)) return;

    $(elemento).textContent = mensaje;
    $(elemento).style.color = error ? "#ff7777" : "#f0c96d";
}

// FORMATO DE DINERO
function formatoDinero(valor) {
    return Number(valor || 0).toLocaleString("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    });
}

// ESCAPAR TEXTO HTML
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// CARGAR MESAS DISPONIBLES
async function cargarMesas() {
    try {
        mesas = await peticion("/mesas");

        const disponibles = mesas.filter(mesa =>
            String(mesa.estado).toUpperCase() === "DISPONIBLE"
        );

        $("mesaSelect").innerHTML =
            '<option value="">Seleccionar mesa</option>';

        disponibles.forEach(mesa => {
            const opcion = document.createElement("option");
            opcion.value = mesa.id;
            opcion.textContent = `${mesa.codigo} - ${mesa.zona}`;
            $("mesaSelect").appendChild(opcion);
        });

        if (disponibles.length === 0) {
            $("mesaSelect").innerHTML =
                '<option value="">No hay mesas disponibles</option>';
        }

    } catch (error) {
        mostrarMensaje("mensajePedido", error.message, true);
    }
}

// CARGAR PRODUCTOS
async function cargarProductos() {
    try {
        productos = await peticion("/productos");

        const disponibles = productos.filter(producto =>
            producto.disponible !== false
        );

        $("productoSelect").innerHTML =
            '<option value="">Seleccionar producto</option>';

        disponibles.forEach(producto => {
            const opcion = document.createElement("option");
            opcion.value = producto.id;
            opcion.textContent =
                `${producto.nombre} - ${formatoDinero(producto.precio)}`;

            $("productoSelect").appendChild(opcion);
        });

    } catch (error) {
        mostrarMensaje("mensajePedido", error.message, true);
    }
}

// AGREGAR PRODUCTO AL CARRITO
function agregarProducto() {
    const productoId = Number($("productoSelect").value);
    const cantidad = Number($("cantidadProducto").value);

    if (!productoId) {
        mostrarMensaje("mensajePedido", "Selecciona un producto.", true);
        return;
    }

    if (!Number.isInteger(cantidad) || cantidad < 1) {
        mostrarMensaje("mensajePedido", "Ingresa una cantidad válida.", true);
        return;
    }

    const producto = productos.find(p => p.id === productoId);

    if (!producto) {
        mostrarMensaje("mensajePedido", "No se encontró el producto.", true);
        return;
    }

    const existente = carrito.find(p => p.productoId === productoId);

    if (existente) {
        existente.cantidad += cantidad;
    } else {
        carrito.push({
            productoId: producto.id,
            nombre: producto.nombre,
            precio: Number(producto.precio),
            cantidad
        });
    }

    dibujarCarrito();

    $("cantidadProducto").value = 1;
    $("productoSelect").value = "";

    mostrarMensaje("mensajePedido", "Producto agregado correctamente.");
}

// DIBUJAR CARRITO
function dibujarCarrito() {
    const cuerpo = $("carritoBody");

    if (carrito.length === 0) {
        cuerpo.innerHTML = `
            <tr>
                <td colspan="5">No hay productos agregados.</td>
            </tr>
        `;
        $("totalPedido").textContent = formatoDinero(0);
        return;
    }

    let total = 0;

    cuerpo.innerHTML = carrito.map((producto, indice) => {
        const subtotal = producto.precio * producto.cantidad;
        total += subtotal;

        return `
            <tr>
                <td>${escaparHTML(producto.nombre)}</td>
                <td>${formatoDinero(producto.precio)}</td>
                <td>${producto.cantidad}</td>
                <td>${formatoDinero(subtotal)}</td>
                <td>
                    <button class="btn-quitar" data-indice="${indice}">
                        Quitar
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    $("totalPedido").textContent = formatoDinero(total);
}

// QUITAR PRODUCTO
$("carritoBody").addEventListener("click", evento => {
    const boton = evento.target.closest("[data-indice]");

    if (!boton) return;

    const indice = Number(boton.dataset.indice);

    carrito.splice(indice, 1);
    dibujarCarrito();
});

// REGISTRAR PEDIDO
async function crearPedido() {
    const mesaId = Number($("mesaSelect").value);

    if (!mesaId) {
        mostrarMensaje("mensajePedido", "Selecciona una mesa.", true);
        return;
    }

    if (carrito.length === 0) {
        mostrarMensaje("mensajePedido", "Agrega productos al pedido.", true);
        return;
    }

    const datos = {
        mesaId,
        productos: carrito.map(producto => ({
            productoId: producto.productoId,
            cantidad: producto.cantidad
        }))
    };

    $("btnCrearPedido").disabled = true;

    try {
        await peticion("/pedidos", {
            method: "POST",
            body: JSON.stringify(datos)
        });

        carrito = [];
        dibujarCarrito();

        mostrarMensaje("mensajePedido", "Pedido registrado correctamente.");

        await cargarMesas();
        await cargarPedidos();

    } catch (error) {
        mostrarMensaje("mensajePedido", error.message, true);
    } finally {
        $("btnCrearPedido").disabled = false;
    }
}

// NOMBRE DE LA MESA
function nombreMesa(pedido) {
    if (pedido.codigoMesa) {
        return `${pedido.codigoMesa} - ${pedido.zonaMesa || ""}`;
    }

    if (pedido.mesa) {
        return `${pedido.mesa.codigo || ""} - ${pedido.mesa.zona || ""}`;
    }

    return `Mesa ${pedido.mesaId}`;
}

// DIBUJAR DETALLES
function crearFilaDetalles(detalles) {
    if (!detalles || detalles.length === 0) {
        return "Sin productos";
    }

    return detalles.map(detalle => `
        <div class="detalle-producto">
            ${escaparHTML(detalle.nombreProducto)}
            <span> x ${detalle.cantidad}</span>
        </div>
    `).join("");
}

// ACTUALIZAR RESUMEN
function actualizarResumen() {
    $("totalPedidos").textContent = pedidos.length;

    $("pedidosPendientes").textContent =
        pedidos.filter(p => p.estado === "PENDIENTE").length;

    $("pedidosPreparacion").textContent =
        pedidos.filter(p => p.estado === "EN_PREPARACION").length;

    $("pedidosListos").textContent =
        pedidos.filter(p => p.estado === "LISTO").length;
}

// DIBUJAR PEDIDOS
function dibujarPedidos() {
    const cuerpo = $("pedidosBody");
    const busqueda = $("buscarPedido").value.toLowerCase().trim();
    const estado = $("filtroEstado").value;

    const filtrados = pedidos.filter(pedido => {
        const mesa = nombreMesa(pedido).toLowerCase();

        const coincideBusqueda =
            String(pedido.id).includes(busqueda) ||
            mesa.includes(busqueda);

        const coincideEstado =
            !estado || pedido.estado === estado;

        return coincideBusqueda && coincideEstado;
    });

    if (filtrados.length === 0) {
        cuerpo.innerHTML = `
            <tr>
                <td colspan="7">No se encontraron pedidos.</td>
            </tr>
        `;
        return;
    }

    cuerpo.innerHTML = filtrados.map(pedido => {
        const fecha = pedido.fechaCreacion
            ? new Date(pedido.fechaCreacion).toLocaleString("es-CO")
            : "Sin fecha";

        let accion = "Sin acciones";

        if (pedido.estado === "LISTO") {
            accion = `
                <button class="btn-pagar" data-id="${pedido.id}">
                    Cobrar pedido
                </button>
            `;
        }

        return `
            <tr>
                <td>#${pedido.id}</td>
                <td>${escaparHTML(nombreMesa(pedido))}</td>
                <td>${crearFilaDetalles(pedido.detalles)}</td>
                <td>${formatoDinero(pedido.total)}</td>
                <td>
                    <span class="estado-pedido estado-${pedido.estado.toLowerCase()}">
                        ${escaparHTML(pedido.estado.replaceAll("_", " "))}
                    </span>
                </td>
                <td>${escaparHTML(fecha)}</td>
                <td>${accion}</td>
            </tr>
        `;
    }).join("");
}

// CARGAR PEDIDOS
async function cargarPedidos() {
    try {
        pedidos = await peticion("/pedidos");

        actualizarResumen();
        dibujarPedidos();

        mostrarMensaje("mensajeLista", "Pedidos actualizados.");

    } catch (error) {
        mostrarMensaje("mensajeLista", error.message, true);
    }
}

// COBRAR PEDIDO: REGISTRAR VENTA
async function cambiarEstado(id) {
    if (!confirm(`¿Confirmas que deseas cobrar el pedido #${id}?`)) {
        return;
    }

    const boton = document.querySelector(`.btn-pagar[data-id="${id}"]`);

    if (boton) {
        boton.disabled = true;
    }

    try {
        const datos = {
            pedidoId: id,
            clienteId: null,
            metodoPago: "EFECTIVO"
        };

        await peticion("/ventas", {
            method: "POST",
            body: JSON.stringify(datos)
        });

        mostrarMensaje(
            "mensajeLista",
            `Pedido #${id} cobrado correctamente.`
        );

        await cargarPedidos();
        await cargarMesas();

    } catch (error) {
        mostrarMensaje("mensajeLista", error.message, true);

        if (boton) {
            boton.disabled = false;
        }
    }
}

// EVENTOS
$("btnAgregarProducto").addEventListener("click", agregarProducto);

$("btnCrearPedido").addEventListener("click", crearPedido);

$("btnActualizarPedidos").addEventListener("click", async () => {
    await cargarPedidos();
    await cargarMesas();
});

$("buscarPedido").addEventListener("input", dibujarPedidos);

$("filtroEstado").addEventListener("change", dibujarPedidos);

$("pedidosBody").addEventListener("click", evento => {
    const boton = evento.target.closest(".btn-pagar");

    if (boton) {
        cambiarEstado(Number(boton.dataset.id));
    }
});

// INICIAR PANEL
async function iniciarPanel() {
    dibujarCarrito();

    await Promise.all([
        cargarMesas(),
        cargarProductos(),
        cargarPedidos()
    ]);
}

if (token && rolActual === "MESERO") {
    iniciarPanel();
}
