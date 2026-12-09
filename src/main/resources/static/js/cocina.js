
const API = "/api";

const token = sessionStorage.getItem("token");
const rolActual = (sessionStorage.getItem("rolUsuario") || "").toUpperCase();

let pedidos = [];
let clienteWebSocket = null;
let audioContext = null;
let audioHabilitado = false;

const $ = (id) => document.getElementById(id);

// VALIDAR SESIÓN
if (!token) {
    window.location.href = "login.html";
}

if (token && rolActual !== "COCINA") {
    window.location.href = "index.html";
}

// INFORMACIÓN DEL USUARIO
$("nombreUsuario").textContent =
    sessionStorage.getItem("nombreUsuario") || "Usuario";

$("rolUsuario").textContent = rolActual;

// CERRAR SESIÓN
$("btnCerrarSesion").addEventListener("click", () => {

    if (clienteWebSocket) {
        clienteWebSocket.deactivate();
    }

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
        throw new Error("No tienes permisos para esta operación.");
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

// ESCAPAR TEXTO
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

// FORMATO DE FECHA
function formatoFecha(fecha) {
    if (!fecha) return "Sin fecha";
    return new Date(fecha).toLocaleString("es-CO");
}

// OBTENER NOMBRE DE MESA
function nombreMesa(pedido) {

    if (pedido.codigoMesa) {
        return `${pedido.codigoMesa} - ${pedido.zonaMesa || ""}`;
    }

    if (pedido.mesa) {
        return `${pedido.mesa.codigo || ""} - ${pedido.mesa.zona || ""}`;
    }

    return `Mesa ${pedido.mesaId}`;
}

// MENSAJES
function mostrarMensaje(mensaje, error = false) {

    $("mensajeCocina").textContent = mensaje;

    $("mensajeCocina").style.color =
        error ? "#ff7777" : "#f0c96d";
}

// ACTUALIZAR RESUMEN
function actualizarResumen() {

    $("totalPendientes").textContent =
        pedidos.filter(p => p.estado === "PENDIENTE").length;

    $("totalPreparacion").textContent =
        pedidos.filter(p => p.estado === "EN_PREPARACION").length;

    $("totalListos").textContent =
        pedidos.filter(p => p.estado === "LISTO").length;

    $("totalPedidos").textContent = pedidos.length;
}

// CREAR TARJETA DE PEDIDO
function crearTarjeta(pedido) {

    const detalles = pedido.detalles || [];

    const productosHTML = detalles.length
        ? detalles.map(detalle => `
            <div class="producto-cocina-item">
                <strong>${escaparHTML(detalle.nombreProducto)}</strong>
                <span>x ${Number(detalle.cantidad)}</span>
            </div>
        `).join("")
        : `<p class="mensaje-cocina">Sin productos registrados.</p>`;

    let estadoTexto = pedido.estado.replaceAll("_", " ");
    let claseEstado = "estado-cocina-pendiente";
    let boton = "";

    if (pedido.estado === "PENDIENTE") {

        boton = `
            <button class="btn-iniciar-preparacion"
                    data-id="${pedido.id}"
                    data-estado="EN_PREPARACION">
                Iniciar preparación
            </button>
        `;
    }

    if (pedido.estado === "EN_PREPARACION") {

        claseEstado = "estado-cocina-preparacion";

        boton = `
            <button class="btn-marcar-listo"
                    data-id="${pedido.id}"
                    data-estado="LISTO">
                Marcar como listo
            </button>
        `;
    }

    if (pedido.estado === "LISTO") {
        claseEstado = "estado-cocina-listo";
    }

    return `
        <article class="tarjeta-pedido-cocina">

            <div class="pedido-cocina-header">
                <h3>Pedido #${pedido.id}</h3>
                <span>${escaparHTML(formatoFecha(pedido.fechaCreacion))}</span>
            </div>

            <div class="pedido-cocina-info">
                <p>
                    <strong>Mesa:</strong>
                    ${escaparHTML(nombreMesa(pedido))}
                </p>

                <p>
                    <strong>Mesero:</strong>
                    ${escaparHTML(pedido.nombreMesero || "No registrado")}
                </p>
            </div>

            <div class="lista-productos-cocina">
                ${productosHTML}
            </div>

            <div class="pedido-cocina-footer">

                <span class="estado-cocina ${claseEstado}">
                    ${escaparHTML(estadoTexto)}
                </span>

                ${boton}

            </div>

        </article>
    `;
}

// DIBUJAR PEDIDOS POR ESTADO
function dibujarPedidos() {

    const pendientes = pedidos.filter(
        p => p.estado === "PENDIENTE"
    );

    const preparacion = pedidos.filter(
        p => p.estado === "EN_PREPARACION"
    );

    const listos = pedidos.filter(
        p => p.estado === "LISTO"
    );

    $("contenedorPendientes").innerHTML =
        pendientes.length
            ? pendientes.map(crearTarjeta).join("")
            : '<p class="mensaje-cocina">No hay pedidos pendientes.</p>';

    $("contenedorPreparacion").innerHTML =
        preparacion.length
            ? preparacion.map(crearTarjeta).join("")
            : '<p class="mensaje-cocina">No hay pedidos en preparación.</p>';

    $("contenedorListos").innerHTML =
        listos.length
            ? listos.map(crearTarjeta).join("")
            : '<p class="mensaje-cocina">No hay pedidos listos.</p>';

    actualizarResumen();
}

// CARGAR PEDIDOS
async function cargarPedidos() {

    try {

        pedidos = await peticion("/pedidos");

        dibujarPedidos();

        mostrarMensaje("Pedidos actualizados correctamente.");

    } catch (error) {

        mostrarMensaje(error.message, true);
    }
}

// ALERTA VISUAL
function mostrarAlertaNuevoPedido(pedido) {

    let alerta = $("alertaNuevoPedido");

    if (!alerta) {

        alerta = document.createElement("div");

        alerta.id = "alertaNuevoPedido";

        alerta.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 99999;
            background: #087b43;
            color: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 5px 20px rgba(0,0,0,.35);
            max-width: 340px;
            font-weight: bold;
            border: 2px solid #d8a83e;
        `;

        document.body.appendChild(alerta);
    }

    alerta.innerHTML = `
        <div style="font-size:18px;margin-bottom:8px;">
            🔔 ¡NUEVO PEDIDO!
        </div>
        <div>Pedido #${Number(pedido.id)}</div>
        <div>Mesa: ${escaparHTML(nombreMesa(pedido))}</div>
        <div>Mesero: ${escaparHTML(pedido.nombreMesero || "No registrado")}</div>
    `;

    alerta.style.display = "block";

    clearTimeout(alerta.timeoutAlerta);

    alerta.timeoutAlerta = setTimeout(() => {
        alerta.style.display = "none";
    }, 8000);
}

// ==========================================
// SISTEMA DE AUDIO
// ==========================================

// CREAR Y ACTIVAR EL CONTEXTO DE AUDIO
async function prepararAudio() {

    try {

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            console.error("Este navegador no soporta Web Audio API.");
            return false;
        }

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            await audioContext.resume();
        }

        audioHabilitado = audioContext.state === "running";

        console.log("Estado del audio:", audioContext.state);

        return audioHabilitado;

    } catch (error) {

        console.error("No se pudo activar el audio:", error);

        audioHabilitado = false;

        return false;
    }
}

// ACTIVAR AUDIO CON UNA INTERACCIÓN REAL DEL USUARIO
async function activarAudio() {

    const activo = await prepararAudio();

    if (activo) {
        mostrarMensaje("Sonido de alertas activado correctamente.");
        console.log("Audio habilitado.");
    }
}

// Escuchar el primer clic, toque o tecla del usuario.
document.addEventListener("pointerdown", activarAudio);
document.addEventListener("keydown", activarAudio);

// REPRODUCIR ALERTA SONORA
async function reproducirAlerta() {

    const activo = await prepararAudio();

    if (!activo) {

        console.warn(
            "El sonido no está habilitado. Haz clic en la pantalla de cocina."
        );

        mostrarMensaje(
            "Haz clic en la pantalla para activar el sonido.",
            true
        );

        return;
    }

    try {

        const ahora = audioContext.currentTime;

        // Tres tonos consecutivos.
        const tonos = [
            { frecuencia: 880, retardo: 0 },
            { frecuencia: 1100, retardo: 0.28 },
            { frecuencia: 880, retardo: 0.56 }
        ];

        tonos.forEach(tono => {

            const oscilador = audioContext.createOscillator();
            const volumen = audioContext.createGain();

            const inicio = ahora + tono.retardo;
            const final = inicio + 0.22;

            oscilador.type = "sine";

            oscilador.frequency.setValueAtTime(
                tono.frecuencia,
                inicio
            );

            volumen.gain.setValueAtTime(0.0001, inicio);

            volumen.gain.exponentialRampToValueAtTime(
                0.35,
                inicio + 0.03
            );

            volumen.gain.exponentialRampToValueAtTime(
                0.0001,
                final
            );

            oscilador.connect(volumen);
            volumen.connect(audioContext.destination);

            oscilador.start(inicio);
            oscilador.stop(final);
        });

        console.log("Alerta sonora reproducida.");

    } catch (error) {

        console.error("Error al reproducir la alerta:", error);
    }
}

// FUNCIÓN DE PRUEBA DISPONIBLE DESDE LA CONSOLA
window.probarSonido = reproducirAlerta;

// RECIBIR NUEVO PEDIDO
function recibirNuevoPedido(pedido) {

    if (!pedido || !pedido.id) {
        return;
    }

    const indice = pedidos.findIndex(
        p => Number(p.id) === Number(pedido.id)
    );

    // Evitar duplicados.
    if (indice !== -1) {
        pedidos[indice] = pedido;
    } else {
        pedidos.push(pedido);
    }

    dibujarPedidos();

    if (pedido.estado === "PENDIENTE" && indice === -1) {

        mostrarAlertaNuevoPedido(pedido);

        // Reproducir sonido cuando llega un pedido nuevo.
        reproducirAlerta();

        mostrarMensaje(
            `¡Nuevo pedido #${pedido.id} recibido!`
        );
    }
}

// CONECTAR WEBSOCKET
function conectarWebSocket() {

    if (!window.StompJs || !window.StompJs.Client) {

        mostrarMensaje(
            "No se pudo cargar la biblioteca WebSocket. Revisa tu conexión a Internet.",
            true
        );

        return;
    }

    const protocolo =
        window.location.protocol === "https:" ? "wss:" : "ws:";

    const direccionWebSocket =
        `${protocolo}//${window.location.host}/ws`;

    clienteWebSocket = new window.StompJs.Client({

        brokerURL: direccionWebSocket,

        // AUTENTICACIÓN JWT PARA STOMP
        connectHeaders: {
            Authorization: `Bearer ${token}`
        },

        reconnectDelay: 5000,

        heartbeatIncoming: 4000,

        heartbeatOutgoing: 4000,

        onConnect: () => {

            console.log("WebSocket conectado correctamente.");

            mostrarMensaje(
                "Conectado. Esperando nuevos pedidos..."
            );

            clienteWebSocket.subscribe(
                "/topic/pedidos",
                mensaje => {

                    try {

                        const pedido = JSON.parse(mensaje.body);

                        recibirNuevoPedido(pedido);

                    } catch (error) {

                        console.error(
                            "Error al recibir el pedido:",
                            error
                        );
                    }
                }
            );
        },

        onStompError: frame => {

            console.error(
                "Error WebSocket:",
                frame.headers["message"]
            );

            mostrarMensaje(
                "Error en la conexión de notificaciones.",
                true
            );
        },

        onWebSocketClose: () => {

            console.warn(
                "WebSocket desconectado. Intentando reconectar..."
            );

            mostrarMensaje(
                "Conexión perdida. Intentando reconectar...",
                true
            );
        },

        onWebSocketError: error => {

            console.error("Error de WebSocket:", error);
        }
    });

    clienteWebSocket.activate();
}

// CAMBIAR ESTADO DEL PEDIDO
async function cambiarEstado(id, estado) {

    const mensajes = {
        EN_PREPARACION: "¿Deseas iniciar la preparación de este pedido?",
        LISTO: "¿Confirmas que este pedido está listo?"
    };

    if (!confirm(mensajes[estado])) {
        return;
    }

    try {

        await peticion(`/pedidos/${id}/estado`, {
            method: "PATCH",
            body: JSON.stringify({ estado })
        });

        mostrarMensaje(
            `Pedido #${id} actualizado correctamente.`
        );

        await cargarPedidos();

    } catch (error) {

        mostrarMensaje(error.message, true);
    }
}

// EVENTOS DE LOS BOTONES
function configurarEventos() {

    document.querySelectorAll(".pedidos-cocina-grid").forEach(contenedor => {

        contenedor.addEventListener("click", evento => {

            const boton = evento.target.closest("[data-estado]");

            if (!boton) return;

            const id = Number(boton.dataset.id);
            const estado = boton.dataset.estado;

            cambiarEstado(id, estado);
        });
    });

    $("btnActualizarCocina").addEventListener(
        "click",
        cargarPedidos
    );
}

// INICIAR PANEL
async function iniciarPanel() {

    configurarEventos();

    await cargarPedidos();

    conectarWebSocket();
}

if (token && rolActual === "COCINA") {
    iniciarPanel();
}

