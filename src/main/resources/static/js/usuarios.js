
const API_USUARIOS = "/api/usuarios";

const token = sessionStorage.getItem("token");
const rolActual = sessionStorage.getItem("rolUsuario");

const tablaUsuarios = document.getElementById("tablaUsuarios");
const mensajeUsuarios = document.getElementById("mensajeUsuarios");

// Verificar que el usuario sea administrador
function verificarAdministrador() {
    if (!token || !rolActual) {
        window.location.replace("login.html");
        return false;
    }

    if (rolActual.trim().toUpperCase() !== "ADMIN") {
        alert("No tienes permisos para acceder a esta sección.");
        window.location.replace("index.html");
        return false;
    }

    return true;
}

// Mostrar información del usuario
function mostrarPerfil() {
    document.getElementById("nombreUsuario").textContent =
        sessionStorage.getItem("nombreUsuario") || "Usuario";

    document.getElementById("rolUsuario").textContent =
        "Administrador";
}

// Cargar usuarios desde Spring Boot
async function cargarUsuarios() {
    try {
        const respuesta = await fetch(API_USUARIOS, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!respuesta.ok) {
            throw new Error("No se pudieron cargar los usuarios. Código: " + respuesta.status);
        }

        const usuarios = await respuesta.json();

        mostrarUsuarios(usuarios);
        actualizarEstadisticas(usuarios);

    } catch (error) {
        console.error("Error:", error);
        mensajeUsuarios.textContent = error.message;
    }
}

// Mostrar usuarios en la tabla
function mostrarUsuarios(usuarios) {
    tablaUsuarios.innerHTML = "";

    if (usuarios.length === 0) {
        tablaUsuarios.innerHTML = `
            <tr>
                <td colspan="6">No hay usuarios registrados.</td>
            </tr>
        `;
        return;
    }

    usuarios.forEach(usuario => {
        const fila = document.createElement("tr");

        const datos = [
            usuario.id,
            usuario.nombre,
            usuario.correo,
            usuario.rol,
            usuario.habilitado ? "Activo" : "Inactivo"
        ];

        datos.forEach(dato => {
            const celda = document.createElement("td");
            celda.textContent = dato;
            fila.appendChild(celda);
        });

        const celdaAcciones = document.createElement("td");
        const botonEstado = document.createElement("button");

        botonEstado.textContent = usuario.habilitado
            ? "Desactivar"
            : "Activar";

        botonEstado.addEventListener("click", () => {
            cambiarEstado(usuario.id, !usuario.habilitado);
        });

        celdaAcciones.appendChild(botonEstado);
        fila.appendChild(celdaAcciones);

        tablaUsuarios.appendChild(fila);
    });
}

// Actualizar estadísticas
function actualizarEstadisticas(usuarios) {
    const activos = usuarios.filter(usuario => usuario.habilitado).length;
    const inactivos = usuarios.length - activos;

    document.getElementById("totalUsuarios").textContent = usuarios.length;
    document.getElementById("usuariosActivos").textContent = activos;
    document.getElementById("usuariosInactivos").textContent = inactivos;
}

// Activar o desactivar un usuario
async function cambiarEstado(id, habilitado) {
    const accion = habilitado ? "activar" : "desactivar";

    if (!confirm(`¿Estás seguro de que deseas ${accion} este usuario?`)) {
        return;
    }

    try {
        const respuesta = await fetch(
            `${API_USUARIOS}/${id}/estado?habilitado=${habilitado}`,
            {
                method: "PATCH",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        if (!respuesta.ok) {
            throw new Error("No se pudo cambiar el estado del usuario.");
        }

        mensajeUsuarios.textContent = "Estado actualizado correctamente.";
        await cargarUsuarios();

    } catch (error) {
        mensajeUsuarios.textContent = error.message;
    }
}

// Cerrar sesión
function cerrarSesion() {
    sessionStorage.clear();
    window.location.replace("login.html");
}

// Inicializar pantalla
document.addEventListener("DOMContentLoaded", () => {
    if (!verificarAdministrador()) return;

    mostrarPerfil();
    cargarUsuarios();
});

// =========================================
// REGISTRO DE NUEVOS USUARIOS
// =========================================

const modalUsuario = document.getElementById("modalUsuario");
const btnNuevoUsuario = document.getElementById("btnNuevoUsuario");
const cerrarModalUsuario = document.getElementById("cerrarModalUsuario");
const cancelarUsuario = document.getElementById("cancelarUsuario");
const formUsuario = document.getElementById("formUsuario");

// Abrir formulario
btnNuevoUsuario.addEventListener("click", () => {
    formUsuario.reset();
    modalUsuario.classList.add("activo");
});

// Cerrar formulario
function cerrarFormularioUsuario() {
    modalUsuario.classList.remove("activo");
}

cerrarModalUsuario.addEventListener("click", cerrarFormularioUsuario);
cancelarUsuario.addEventListener("click", cerrarFormularioUsuario);

// Registrar usuario
formUsuario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const boton = document.getElementById("guardarUsuario");
    boton.disabled = true;
    boton.textContent = "Registrando...";

    const usuario = {
        nombre: document.getElementById("nombreNuevo").value.trim(),
        correo: document.getElementById("correoNuevo").value.trim(),
        password: document.getElementById("passwordNuevo").value,
        rol: document.getElementById("rolNuevo").value
    };

    try {
        const respuesta = await fetch("/api/auth/registro", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(usuario)
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                datos.message || datos.mensaje || "No se pudo registrar el usuario."
            );
        }

        cerrarFormularioUsuario();
        formUsuario.reset();

        mensajeUsuarios.textContent =
            "Usuario registrado correctamente.";

        await cargarUsuarios();

    } catch (error) {
        mensajeUsuarios.textContent = error.message;
    } finally {
        boton.disabled = false;
        boton.textContent = "Registrar usuario";
    }
});
