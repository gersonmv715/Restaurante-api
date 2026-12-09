
/* =========================================
   DONDE ALFREDO - GESTIÓN DE PEDIDOS
========================================= */

const API = "http://localhost:8081/api";

const token = sessionStorage.getItem("token");
const rol = (sessionStorage.getItem("rolUsuario") || "")
    .trim()
    .toUpperCase();

let mesas = [];
let productos = [];
let pedidos = [];
let carrito = [];

const $ = id => document.getElementById(id);

/* =========================================
   VALIDACIÓN DE SESIÓN Y ROLES
========================================= */

if (!token) {
    window.location.href = "login.html";
    throw new Error("Sesión no iniciada.");
}

if (!["ADMIN", "MESERO", "COCINA"].includes(rol)) {
    alert("No tienes permisos para acceder.");
    window.location.href = "login.html";
    throw new Error("Rol no autorizado.");
}

const esAdmin = rol === "ADMIN";
const esMesero = rol === "MESERO";
const esCocina = rol === "COCINA";

/* =========================================
   INFORMACIÓN DEL USUARIO
========================================= */

if ($("nombreUsuario")) {
    $("nombreUsuario").textContent =
        sessionStorage.getItem("nombreUsuario") || "Usuario";
}

if ($("rolUsuario")) {
    $("rolUsuario").textContent = rol;
}

if (!esAdmin && $("menuUsuarios")) {
    $("menuUsuarios").style.display = "none";
}

if (esCocina && $("panelCrearPedido")) {
    $("panelCrearPedido").style.display = "none";
}

/* =========================================
   CONEXIÓN CON SPRING BOOT
========================================= */

async function peticion(endpoint, opciones = {}) {

    const respuesta = await fetch(`${API}${endpoint}`, {
        ...opciones,
        headers: {
            "Authorization": `Bearer ${token}`,
            ...(opciones.body ? {
                "Content-Type": "application/json"
            } : {}),
            ...opciones.headers
        }
    });

    if (respuesta.status === 401 || respuesta.status === 403) {
        throw new Error(
            "No tienes autorización para realizar esta operación."
        );
    }

    if (!respuesta.ok) {
        const mensaje = await respuesta.text();
        throw new Error(mensaje || `Error HTTP ${respuesta.status}`);
    }

    if (respuesta.status === 204) {
        return null;
    }

    return respuesta.json();
}

/* =========================================
   FUNCIONES GENERALES
========================================= */

function formatoDinero(valor) {

    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(Number(valor || 0));
}

function mostrarMensaje(id, mensaje, error = false) {

    const elemento = $(id);

    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.style.color = error ? "#b83232" : "#0c604b";
}

/* =========================================
   CARGAR MESAS
========================================= */

async function cargarMesas() {

    if (esCocina) return;

    try {

        mesas = await peticion("/mesas");

        const select = $("mesaSelect");

        if (!select) return;

        select.innerHTML =
            '<option value="">Selecciona una mesa</option>';

        mesas
            .filter(mesa =>
                String(mesa.estado || "").trim().toUpperCase()
                === "DISPONIBLE"
            )
            .forEach(mesa => {

                const opcion = document.createElement("option");

                opcion.value = mesa.id;

                opcion.textContent =
                    `${mesa.codigo} - ${mesa.zona}`;

                select.appendChild(opcion);
            });

        if (select.options.length === 1) {

            select.innerHTML =
                '<option value="">No hay mesas disponibles</option>';
        }

    } catch (error) {

        mostrarMensaje("mensajePedido", error.message, true);
    }
}

/* =========================================
   CARGAR PRODUCTOS
========================================= */

async function cargarProductos() {

    if (esCocina) return;

    try {

        productos = await peticion("/productos");

        const select = $("productoSelect");

        if (!select) return;

        select.innerHTML =
            '<option value="">Selecciona un producto</option>';

        productos
            .filter(producto => producto.disponible !== false)
            .forEach(producto => {

                const opcion = document.createElement("option");

                opcion.value = producto.id;

                opcion.textContent =
                    `${producto.nombre} - ${formatoDinero(producto.precio)}`;

                select.appendChild(opcion);
            });

    } catch (error) {

        mostrarMensaje("mensajePedido", error.message, true);
    }
}

/* =========================================
   AGREGAR PRODUCTOS AL CARRITO
========================================= */

function agregarProducto() {

    const productoId = Number($("productoSelect").value);
    const cantidad = Number($("cantidadProducto").value);

    if (!productoId) {
        alert("Selecciona un producto.");
        return;
    }

    if (!Number.isInteger(cantidad) || cantidad < 1) {
        alert("Ingresa una cantidad válida.");
        return;
    }

    const producto = productos.find(
        p => Number(p.id) === productoId
    );

    if (!producto) {
        alert("No se encontró el producto.");
        return;
    }

    const existente = carrito.find(
        p => p.productoId === productoId
    );

    if (existente) {

        existente.cantidad += cantidad;

    } else {

        carrito.push({
            productoId: productoId,
            nombre: producto.nombre,
            precio: Number(producto.precio),
            cantidad: cantidad
        });
    }

    $("cantidadProducto").value = 1;
    $("productoSelect").value = "";

    dibujarCarrito();
}

/* =========================================
   MOSTRAR CARRITO
========================================= */

function dibujarCarrito() {

    const tbody = $("carritoBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    let total = 0;

    if (carrito.length === 0) {

        tbody.innerHTML =
            '<tr><td colspan="5">No hay productos agregados</td></tr>';
    }

    carrito.forEach((item, indice) => {

        const subtotal = item.precio * item.cantidad;

        total += subtotal;

        const fila = document.createElement("tr");

        const valores = [
            item.nombre,
            formatoDinero(item.precio),
            item.cantidad,
            formatoDinero(subtotal)
        ];

        valores.forEach(valor => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.appendChild(celda);
        });

        const celdaAccion = document.createElement("td");

        const botonEliminar = document.createElement("button");

        botonEliminar.textContent = "Eliminar";
        botonEliminar.className = "btn-eliminar";

        botonEliminar.addEventListener("click", () => {

            carrito.splice(indice, 1);

            dibujarCarrito();
        });

        celdaAccion.appendChild(botonEliminar);

        fila.appendChild(celdaAccion);

        tbody.appendChild(fila);
    });

    if ($("totalPedido")) {
        $("totalPedido").textContent = formatoDinero(total);
    }
}

/* =========================================
   CREAR PEDIDO
========================================= */

async function crearPedido() {

    const mesaId = Number($("mesaSelect").value);

    if (!mesaId) {
        alert("Selecciona una mesa disponible.");
        return;
    }

    if (carrito.length === 0) {
        alert("Agrega al menos un producto.");
        return;
    }

    const mesaSeleccionada = mesas.find(
        mesa => Number(mesa.id) === mesaId
    );

    if (!mesaSeleccionada ||
        String(mesaSeleccionada.estado).toUpperCase() !== "DISPONIBLE") {

        alert("La mesa ya no está disponible. Actualiza las mesas.");
        await cargarMesas();
        return;
    }

    const datos = {

        mesaId: mesaId,

        productos: carrito.map(item => ({
            productoId: item.productoId,
            cantidad: item.cantidad
        }))
    };

    try {

        $("btnCrearPedido").disabled = true;

        await peticion("/pedidos", {
            method: "POST",
            body: JSON.stringify(datos)
        });

        carrito = [];

        dibujarCarrito();

        $("mesaSelect").value = "";

        mostrarMensaje(
            "mensajePedido",
            "Pedido registrado correctamente."
        );

        await cargarMesas();
        await cargarPedidos();

    } catch (error) {

        mostrarMensaje("mensajePedido", error.message, true);

    } finally {

        $("btnCrearPedido").disabled = false;
    }
}

/* =========================================
   INFORMACIÓN DE MESAS Y MESEROS
========================================= */

function nombreMesa(pedido) {

    const codigo = pedido.codigoMesa ||
        (pedido.mesa ? pedido.mesa.codigo : null) ||
        (pedido.mesaId ? `Mesa #${pedido.mesaId}` : "Sin mesa");

    const zona = pedido.zonaMesa ||
        (pedido.mesa ? pedido.mesa.zona : "");

    return zona ? `${codigo} - ${zona}` : codigo;
}

function nombreMesero(pedido) {

    return pedido.nombreMesero ||
        (pedido.mesero
            ? pedido.mesero.nombre || pedido.mesero.correo
            : null) ||
        "No disponible";
}

function fechaPedido(fecha) {

    if (!fecha) return "No disponible";

    const fechaObjeto = new Date(fecha);

    if (Number.isNaN(fechaObjeto.getTime())) {
        return fecha;
    }

    return fechaObjeto.toLocaleString("es-CO");
}

/* =========================================
   BOTONES PARA CAMBIAR ESTADO
========================================= */

function crearBoton(texto, estado, pedidoId) {

    const boton = document.createElement("button");

    boton.textContent = texto;
    boton.className = "btn-accion";

    boton.addEventListener("click", () => {

        cambiarEstado(pedidoId, estado);
    });

    return boton;
}

/* =========================================
   BOTÓN PARA REGISTRAR EL PAGO
========================================= */

function crearBotonPagar(pedidoId) {

    const boton = document.createElement("button");

    boton.textContent = "Pagar";
    boton.className = "btn-accion";

    boton.addEventListener("click", () => {

        window.location.href = `ventas.html?pedidoId=${encodeURIComponent(pedidoId)}`;
    });

    return boton;
}

/* =========================================
   MOSTRAR DETALLES DEL PEDIDO
========================================= */

function crearFilaDetalles(pedido) {

    const fila = document.createElement("tr");

    fila.className = "fila-detalles";

    const celda = document.createElement("td");

    celda.colSpan = 8;

    const contenedor = document.createElement("div");

    contenedor.className = "contenedor-detalles";

    const titulo = document.createElement("h3");

    titulo.textContent = `Productos del pedido #${pedido.id}`;

    contenedor.appendChild(titulo);

    const detalles = Array.isArray(pedido.detalles)
        ? pedido.detalles
        : [];

    if (detalles.length === 0) {

        const mensaje = document.createElement("p");

        mensaje.textContent = "Este pedido no tiene productos registrados.";

        contenedor.appendChild(mensaje);

    } else {

        const tabla = document.createElement("table");

        tabla.className = "tabla-detalles";

        const thead = document.createElement("thead");
        const encabezado = document.createElement("tr");

        [
            "Producto",
            "Cantidad",
            "Precio unitario",
            "Subtotal"
        ].forEach(texto => {

            const th = document.createElement("th");

            th.textContent = texto;

            encabezado.appendChild(th);
        });

        thead.appendChild(encabezado);
        tabla.appendChild(thead);

        const tbody = document.createElement("tbody");

        detalles.forEach(detalle => {

            const filaDetalle = document.createElement("tr");

            const valores = [
                detalle.nombreProducto || "Producto sin nombre",
                detalle.cantidad ?? 0,
                formatoDinero(detalle.precioUnitario),
                formatoDinero(detalle.subtotal)
            ];

            valores.forEach(valor => {

                const td = document.createElement("td");

                td.textContent = valor;

                filaDetalle.appendChild(td);
            });

            tbody.appendChild(filaDetalle);
        });

        tabla.appendChild(tbody);

        contenedor.appendChild(tabla);
    }

    const total = document.createElement("p");

    total.className = "total-detalles";
    total.textContent = `Total del pedido: ${formatoDinero(pedido.total)}`;

    contenedor.appendChild(total);

    celda.appendChild(contenedor);

    fila.appendChild(celda);

    return fila;
}

/* =========================================
   MOSTRAR PEDIDOS
========================================= */

function dibujarPedidos() {

    const tbody = $("pedidosBody");

    if (!tbody) return;

    tbody.innerHTML = "";

    const busqueda = $("buscarPedido")
        ? $("buscarPedido").value.trim().toLowerCase()
        : "";

    const filtro = $("filtroEstado")
        ? $("filtroEstado").value
        : "";

    const filtrados = pedidos.filter(pedido => {

        const coincideEstado =
            !filtro || pedido.estado === filtro;

        const texto = [
            pedido.id,
            nombreMesa(pedido),
            nombreMesero(pedido)
        ].join(" ").toLowerCase();

        return coincideEstado && texto.includes(busqueda);
    });

    if (filtrados.length === 0) {

        tbody.innerHTML =
            '<tr><td colspan="8">No se encontraron pedidos.</td></tr>';

        return;
    }

    filtrados.forEach(pedido => {

        const fila = document.createElement("tr");

        const valores = [
            `#${pedido.id}`,
            nombreMesa(pedido),
            nombreMesero(pedido),
            fechaPedido(pedido.fechaCreacion),
            formatoDinero(pedido.total)
        ];

        valores.forEach(valor => {

            const celda = document.createElement("td");

            celda.textContent = valor;

            fila.appendChild(celda);
        });

        /* ESTADO */

        const celdaEstado = document.createElement("td");

        const etiqueta = document.createElement("span");

        etiqueta.className =
            `estado-pedido estado-${String(pedido.estado || "").toLowerCase()}`;

        etiqueta.textContent =
            String(pedido.estado || "").replaceAll("_", " ");

        celdaEstado.appendChild(etiqueta);

        fila.appendChild(celdaEstado);

        /* DETALLES */

        const celdaDetalles = document.createElement("td");

        const botonDetalles = document.createElement("button");

        botonDetalles.textContent = "Ver detalles";
        botonDetalles.className = "btn-accion";

        const filaDetalles = crearFilaDetalles(pedido);

        filaDetalles.style.display = "none";

        botonDetalles.addEventListener("click", () => {

            const estaOculto = filaDetalles.style.display === "none";

            filaDetalles.style.display = estaOculto ? "table-row" : "none";

            botonDetalles.textContent =
                estaOculto ? "Ocultar detalles" : "Ver detalles";
        });

        celdaDetalles.appendChild(botonDetalles);

        fila.appendChild(celdaDetalles);

        /* ACCIONES */

        const celdaAcciones = document.createElement("td");

        if (esAdmin || esCocina) {

            if (pedido.estado === "PENDIENTE") {

                celdaAcciones.appendChild(
                    crearBoton(
                        "En preparación",
                        "EN_PREPARACION",
                        pedido.id
                    )
                );
            }

            if (pedido.estado === "EN_PREPARACION") {

                celdaAcciones.appendChild(
                    crearBoton(
                        "Listo",
                        "LISTO",
                        pedido.id
                    )
                );
            }
        }

        /* FLUJO DE PAGO */

        if (esAdmin || esMesero) {

            if (pedido.estado === "LISTO") {

                celdaAcciones.appendChild(
                    crearBotonPagar(pedido.id)
                );
            }
        }

        if (!celdaAcciones.hasChildNodes()) {

            celdaAcciones.textContent = "Sin acciones";
        }

        fila.appendChild(celdaAcciones);

        tbody.appendChild(fila);

        /* FILA EXPANDIBLE DE DETALLES */

        tbody.appendChild(filaDetalles);
    });
}

/* =========================================
   RESUMEN DE PEDIDOS
========================================= */

function actualizarResumen() {

    if ($("totalPedidos")) {
        $("totalPedidos").textContent = pedidos.length;
    }

    if ($("pedidosPendientes")) {
        $("pedidosPendientes").textContent =
            pedidos.filter(p => p.estado === "PENDIENTE").length;
    }

    if ($("pedidosPreparacion")) {
        $("pedidosPreparacion").textContent =
            pedidos.filter(p => p.estado === "EN_PREPARACION").length;
    }

    if ($("pedidosListos")) {
        $("pedidosListos").textContent =
            pedidos.filter(p => p.estado === "LISTO").length;
    }
}

/* =========================================
   CONSULTAR PEDIDOS
========================================= */

async function cargarPedidos() {

    try {

        pedidos = await peticion("/pedidos");

        if (!Array.isArray(pedidos)) {
            pedidos = [];
        }

        actualizarResumen();

        dibujarPedidos();

        mostrarMensaje(
            "mensajeLista",
            "Pedidos actualizados."
        );

    } catch (error) {

        mostrarMensaje("mensajeLista", error.message, true);
    }
}

/* =========================================
   CAMBIAR ESTADO DEL PEDIDO
========================================= */

async function cambiarEstado(id, estado) {

    // PAGADO se gestiona exclusivamente desde ventas.
    if (estado === "PAGADO") {

        window.location.href =
            `ventas.html?pedidoId=${encodeURIComponent(id)}`;

        return;
    }

    // Estados permitidos en el flujo de cocina.
    if (!["EN_PREPARACION", "LISTO"].includes(estado)) {

        mostrarMensaje(
            "mensajeLista",
            "Estado no permitido desde este módulo.",
            true
        );

        return;
    }

    try {

        await peticion(`/pedidos/${id}/estado`, {

            method: "PATCH",

            body: JSON.stringify({
                estado: estado
            })
        });

        await Promise.all([
            cargarPedidos(),
            cargarMesas()
        ]);

        mostrarMensaje(
            "mensajeLista",
            `Pedido #${id} actualizado correctamente.`
        );

    } catch (error) {

        mostrarMensaje("mensajeLista", error.message, true);
    }
}

/* =========================================
   EVENTOS
========================================= */

if ($("btnAgregarProducto")) {
    $("btnAgregarProducto").addEventListener(
        "click",
        agregarProducto
    );
}

if ($("btnCrearPedido")) {
    $("btnCrearPedido").addEventListener(
        "click",
        crearPedido
    );
}

if ($("btnActualizarPedidos")) {
    $("btnActualizarPedidos").addEventListener(
        "click",
        async () => {

            await Promise.all([
                cargarPedidos(),
                cargarMesas()
            ]);
        }
    );
}

if ($("buscarPedido")) {
    $("buscarPedido").addEventListener(
        "input",
        dibujarPedidos
    );
}

if ($("filtroEstado")) {
    $("filtroEstado").addEventListener(
        "change",
        dibujarPedidos
    );
}

/* =========================================
   CERRAR SESIÓN
========================================= */

if ($("btnCerrarSesion")) {

    $("btnCerrarSesion").addEventListener("click", () => {

        sessionStorage.clear();

        window.location.href = "login.html";
    });
}

/* =========================================
   INICIAR MÓDULO
========================================= */

async function iniciarModulo() {

    dibujarCarrito();

    await Promise.all([
        cargarMesas(),
        cargarProductos(),
        cargarPedidos()
    ]);
}

iniciarModulo();
