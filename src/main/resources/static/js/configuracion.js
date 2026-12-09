
const API = "/api/configuracion";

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
        : rolActual === "MESERO"
            ? "meseros.html"
            : "login.html";
}

const form = document.getElementById("formConfiguracion");

const nombreUsuario = document.getElementById("nombreUsuario");
const rolUsuario = document.getElementById("rolUsuario");

const nombreRestaurante = document.getElementById("nombreRestaurante");
const direccion = document.getElementById("direccion");
const telefono = document.getElementById("telefono");
const correo = document.getElementById("correo");
const identificacionTributaria =
    document.getElementById("identificacionTributaria");

const moneda = document.getElementById("moneda");
const impuesto = document.getElementById("impuesto");

const mensaje = document.getElementById("mensajeConfiguracion");
const btnGuardar = document.getElementById("btnGuardar");
const btnRecargar = document.getElementById("btnRecargar");
const btnCerrarSesion = document.getElementById("btnCerrarSesion");

nombreUsuario.textContent =
    sessionStorage.getItem("nombreUsuario") || "Administrador";

rolUsuario.textContent = rolActual;

function mostrarMensaje(texto, tipo) {
    mensaje.textContent = texto;
    mensaje.className = `mensaje-configuracion ${tipo}`;
}

async function cargarConfiguracion() {

    btnRecargar.disabled = true;

    try {

        const respuesta = await fetch(API, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (respuesta.status === 401) {
            cerrarSesion();
            return;
        }

        if (respuesta.status === 403) {
            throw new Error("No tienes permisos para acceder a la configuración.");
        }

        if (!respuesta.ok) {
            throw new Error("No fue posible cargar la configuración.");
        }

        const datos = await respuesta.json();

        nombreRestaurante.value = datos.nombreRestaurante || "Donde Alfredo";
        direccion.value = datos.direccion || "";
        telefono.value = datos.telefono || "";
        correo.value = datos.correo || "";
        identificacionTributaria.value =
            datos.identificacionTributaria || "";

        moneda.value = datos.moneda || "COP";
        impuesto.value = datos.impuesto ?? 0;

    } catch (error) {

        console.error("Error al cargar configuración:", error);
        mostrarMensaje(error.message, "error");

    } finally {

        btnRecargar.disabled = false;
    }
}

async function guardarConfiguracion(evento) {

    evento.preventDefault();

    if (!form.reportValidity()) {
        return;
    }

    const datos = {
        nombreRestaurante: nombreRestaurante.value.trim(),
        direccion: direccion.value.trim(),
        telefono: telefono.value.trim(),
        correo: correo.value.trim(),
        identificacionTributaria:
            identificacionTributaria.value.trim(),
        moneda: moneda.value,
        impuesto: Number(impuesto.value)
    };

    if (!datos.nombreRestaurante) {
        mostrarMensaje("El nombre del restaurante es obligatorio.", "error");
        return;
    }

    btnGuardar.disabled = true;
    btnGuardar.textContent = "Guardando...";

    try {

        const respuesta = await fetch(API, {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });

        if (respuesta.status === 401) {
            cerrarSesion();
            return;
        }

        if (respuesta.status === 403) {
            throw new Error("No tienes permisos para guardar la configuración.");
        }

        const resultado = await respuesta.json().catch(() => null);

        if (!respuesta.ok) {
            throw new Error(
                resultado?.message || "No fue posible guardar los cambios."
            );
        }

        mostrarMensaje(
            "La configuración se guardó correctamente.",
            "exito"
        );

    } catch (error) {

        console.error("Error al guardar configuración:", error);
        mostrarMensaje(error.message, "error");

    } finally {

        btnGuardar.disabled = false;
        btnGuardar.textContent = "Guardar configuración";
    }
}

function cerrarSesion() {

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nombreUsuario");
    sessionStorage.removeItem("correoUsuario");
    sessionStorage.removeItem("rolUsuario");

    window.location.href = "login.html";
}

form.addEventListener("submit", guardarConfiguracion);
btnRecargar.addEventListener("click", cargarConfiguracion);
btnCerrarSesion.addEventListener("click", cerrarSesion);

cargarConfiguracion();
