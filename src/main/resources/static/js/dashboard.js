
// =========================================
// PROTECCIÓN DE SESIÓN
// =========================================

function verificarSesion() {
    const token = sessionStorage.getItem("token");
    const rol = sessionStorage.getItem("rolUsuario");

    const rolesPermitidos = ["ADMIN", "COCINA", "MESEROS"];

    if (!token || !rol) {
        window.location.replace("login.html");
        return false;
    }

    if (!rolesPermitidos.includes(rol.trim().toUpperCase())) {
        sessionStorage.clear();
        window.location.replace("login.html");
        return false;
    }

    return true;
}

// =========================================
// FORMATO DE MONEDA COLOMBIANA
// =========================================

function formatoMoneda(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(valor);
}

// =========================================
// FECHA ACTUAL
// =========================================

function mostrarFecha() {
    const fecha = new Date();

    const opciones = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    };

    const elementoFecha = document.getElementById("currentDate");

    if (elementoFecha) {
        elementoFecha.textContent =
            fecha.toLocaleDateString("es-CO", opciones);
    }
}

// =========================================
// DATOS INICIALES DEL DASHBOARD
// =========================================

const datosDashboard = {
    ventas: 0,
    pedidos: 0,
    clientes: 0,
    ganancia: 0,
    mesasDisponibles: 0,
    mesasOcupadas: 0,
    mesasReservadas: 0
};

// =========================================
// ACTUALIZAR ESTADÍSTICAS
// =========================================

function actualizarDashboard(datos) {

    document.getElementById("totalVentas").textContent =
        formatoMoneda(datos.ventas);

    document.getElementById("totalPedidos").textContent =
        datos.pedidos;

    document.getElementById("totalClientes").textContent =
        datos.clientes;

    document.getElementById("gananciaNeta").textContent =
        formatoMoneda(datos.ganancia);

    document.getElementById("mesasDisponibles").textContent =
        datos.mesasDisponibles;

    document.getElementById("mesasOcupadas").textContent =
        datos.mesasOcupadas;

    document.getElementById("mesasReservadas").textContent =
        datos.mesasReservadas;
}

// =========================================
// INICIALIZAR DASHBOARD
// =========================================

document.addEventListener("DOMContentLoaded", () => {

    if (!verificarSesion()) {
        return;
    }
    // Mostrar información del usuario autenticado
    const nombre = sessionStorage.getItem("nombreUsuario");
    const rol = sessionStorage.getItem("rolUsuario");

    document.getElementById("nombreUsuario").textContent = nombre || "Usuario";

    const roles = {
        ADMIN: "Administrador",
        COCINA: "Personal de cocina",
        MESEROS: "Mesero"
    };

    document.getElementById("rolUsuario").textContent =
        roles[rol?.toUpperCase()] || "Usuario";

    mostrarFecha();
    actualizarDashboard(datosDashboard);

});

function cerrarSesion() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nombreUsuario");
    sessionStorage.removeItem("correoUsuario");
    sessionStorage.removeItem("rolUsuario");

    window.location.replace("login.html");
}

function cerrarSesion() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nombreUsuario");
    sessionStorage.removeItem("correoUsuario");
    sessionStorage.removeItem("rolUsuario");

    window.location.replace("login.html");
}
