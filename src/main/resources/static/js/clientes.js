
const API = "/api/clientes";

const token = sessionStorage.getItem("token");
const rolActual = (sessionStorage.getItem("rolUsuario") || "").toUpperCase();

let clientes = [];

const $ = id => document.getElementById(id);

// VALIDAR SESIÓN
if (!token) {
    window.location.href = "login.html";
}

// INFORMACIÓN DEL USUARIO
$("nombreUsuario").textContent =
    sessionStorage.getItem("nombreUsuario") || "Usuario";

$("rolUsuario").textContent = rolActual;

// CERRAR SESIÓN
$("btnCerrarSesion").addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "login.html";
});

// PETICIONES AL BACKEND
async function peticion(endpoint, opciones = {}) {

    const respuesta = await fetch(`${API}${endpoint}`, {
        ...opciones,
        headers: {
            Authorization: `Bearer ${token}`,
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
        throw new Error("No tienes permisos para esta operación.");
    }

    if (!respuesta.ok) {
        const texto = await respuesta.text();

        let mensaje = texto || `Error HTTP ${respuesta.status}`;

        try {
            const datos = JSON.parse(texto);
            mensaje = datos.message || datos.mensaje || mensaje;
        } catch (_) {}

        throw new Error(mensaje);
    }

    if (respuesta.status === 204) {
        return null;
    }

    return respuesta.json();
}

// ESCAPAR HTML
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// MOSTRAR MENSAJES
function mostrarMensaje(mensaje, error = false) {

    $("mensajeClientes").textContent = mensaje;

    $("mensajeClientes").style.color =
        error ? "#ff7777" : "#f0c96d";
}

// ACTUALIZAR CONTADORES
function actualizarResumen() {

    $("totalClientes").textContent = clientes.length;
    $("clientesRegistrados").textContent = clientes.length;
}

// DIBUJAR TABLA
function dibujarClientes() {

    const tabla = $("tablaClientes");

    if (!clientes.length) {

        tabla.innerHTML = `
            <tr>
                <td colspan="7">
                    No se encontraron clientes registrados.
                </td>
            </tr>
        `;

        actualizarResumen();
        return;
    }

    tabla.innerHTML = clientes.map(cliente => `

        <tr>
            <td>${cliente.id}</td>

            <td>
                ${escaparHTML(cliente.tipoDocumento)}
                ${escaparHTML(cliente.numeroDocumento)}
            </td>

            <td>${escaparHTML(cliente.nombre)}</td>

            <td>${escaparHTML(cliente.correo || "No registrado")}</td>

            <td>${escaparHTML(cliente.telefono || "No registrado")}</td>

            <td>${escaparHTML(cliente.ciudad || "No registrada")}</td>

            <td>
                <div class="acciones-cliente">

                    <button
                        class="btn-editar-cliente"
                        data-editar="${cliente.id}">
                        Editar
                    </button>

                    <button
                        class="btn-eliminar-cliente"
                        data-eliminar="${cliente.id}">
                        Eliminar
                    </button>

                </div>
            </td>
        </tr>

    `).join("");

    actualizarResumen();
}

// CARGAR CLIENTES
async function cargarClientes() {

    try {

        clientes = await peticion("");

        dibujarClientes();

        mostrarMensaje("Clientes cargados correctamente.");

    } catch (error) {

        mostrarMensaje(error.message, true);
    }
}

// BUSCAR CLIENTES
async function buscarClientes() {

    const termino = $("buscarCliente").value.trim();

    if (!termino) {
        await cargarClientes();
        return;
    }

    try {

        let resultados;

        if (/^\d+$/.test(termino)) {

            resultados = await peticion(
                `/documento/${encodeURIComponent(termino)}`
            );

            // También buscar por nombre si no hay coincidencia documental.
            if (!resultados.length) {
                resultados = await peticion(
                    `/buscar?nombre=${encodeURIComponent(termino)}`
                );
            }

        } else {

            resultados = await peticion(
                `/buscar?nombre=${encodeURIComponent(termino)}`
            );
        }

        clientes = resultados;

        dibujarClientes();

        mostrarMensaje(
            `${clientes.length} cliente(s) encontrado(s).`
        );

    } catch (error) {

        mostrarMensaje(error.message, true);
    }
}

// ABRIR MODAL
function abrirModal(cliente = null) {

    $("formCliente").reset();

    $("clienteId").value = cliente ? cliente.id : "";

    $("tituloModalCliente").textContent =
        cliente ? "Editar cliente" : "Nuevo cliente";

    $("btnGuardarCliente").textContent =
        cliente ? "Actualizar cliente" : "Guardar cliente";

    if (cliente) {

        $("tipoDocumento").value = cliente.tipoDocumento || "";
        $("numeroDocumento").value = cliente.numeroDocumento || "";
        $("nombreCliente").value = cliente.nombre || "";
        $("correoCliente").value = cliente.correo || "";
        $("telefonoCliente").value = cliente.telefono || "";
        $("direccionCliente").value = cliente.direccion || "";
        $("ciudadCliente").value = cliente.ciudad || "";
    }

    $("modalCliente").classList.add("visible");
}

// CERRAR MODAL
function cerrarModal() {
    $("modalCliente").classList.remove("visible");
}

// GUARDAR CLIENTE
async function guardarCliente(evento) {

    evento.preventDefault();

    const id = $("clienteId").value;

    const cliente = {
        tipoDocumento: $("tipoDocumento").value,
        numeroDocumento: $("numeroDocumento").value.trim(),
        nombre: $("nombreCliente").value.trim(),
        correo: $("correoCliente").value.trim(),
        telefono: $("telefonoCliente").value.trim(),
        direccion: $("direccionCliente").value.trim(),
        ciudad: $("ciudadCliente").value.trim()
    };

    if (!cliente.tipoDocumento ||
        !cliente.numeroDocumento ||
        !cliente.nombre) {

        mostrarMensaje(
            "Completa los campos obligatorios.",
            true
        );

        return;
    }

    try {

        if (id) {

            await peticion(`/${id}`, {
                method: "PUT",
                body: JSON.stringify(cliente)
            });

            mostrarMensaje("Cliente actualizado correctamente.");

        } else {

            await peticion("", {
                method: "POST",
                body: JSON.stringify(cliente)
            });

            mostrarMensaje("Cliente registrado correctamente.");
        }

        cerrarModal();

        await cargarClientes();

    } catch (error) {

        mostrarMensaje(error.message, true);
    }
}

// EDITAR CLIENTE
function editarCliente(id) {

    const cliente = clientes.find(
        c => Number(c.id) === Number(id)
    );

    if (!cliente) {
        mostrarMensaje("No se encontró el cliente.", true);
        return;
    }

    abrirModal(cliente);
}

// ELIMINAR CLIENTE
async function eliminarCliente(id) {

    const cliente = clientes.find(
        c => Number(c.id) === Number(id)
    );

    if (!cliente) return;

    const confirmar = confirm(
        `¿Estás seguro de eliminar al cliente ${cliente.nombre}?`
    );

    if (!confirmar) return;

    try {

        await peticion(`/${id}`, {
            method: "DELETE"
        });

        mostrarMensaje("Cliente eliminado correctamente.");

        await cargarClientes();

    } catch (error) {

        mostrarMensaje(
            error.message,
            true
        );
    }
}

// EVENTOS DE LA TABLA
$("tablaClientes").addEventListener("click", evento => {

    const botonEditar = evento.target.closest("[data-editar]");
    const botonEliminar = evento.target.closest("[data-eliminar]");

    if (botonEditar) {
        editarCliente(Number(botonEditar.dataset.editar));
    }

    if (botonEliminar) {
        eliminarCliente(Number(botonEliminar.dataset.eliminar));
    }
});

// EVENTOS GENERALES
$("btnNuevoCliente").addEventListener("click", () => abrirModal());

$("btnCerrarModal").addEventListener("click", cerrarModal);

$("btnCancelarCliente").addEventListener("click", cerrarModal);

$("formCliente").addEventListener("submit", guardarCliente);

$("btnBuscarCliente").addEventListener("click", buscarClientes);

$("buscarCliente").addEventListener("keydown", evento => {
    if (evento.key === "Enter") {
        buscarClientes();
    }
});

$("btnLimpiarBusqueda").addEventListener("click", async () => {
    $("buscarCliente").value = "";
    await cargarClientes();
});

$("btnActualizarClientes").addEventListener("click", cargarClientes);

// CERRAR MODAL AL HACER CLIC FUERA
$("modalCliente").addEventListener("click", evento => {

    if (evento.target === $("modalCliente")) {
        cerrarModal();
    }
});

// INICIAR
cargarClientes();
