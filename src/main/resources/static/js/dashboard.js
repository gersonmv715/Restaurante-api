
// Formato de moneda colombiana
function formatoMoneda(valor) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(valor);
}

// Fecha actual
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

// Datos iniciales de demostración
// Después serán consultados desde Spring Boot.
const datosDashboard = {
    ventas: 0,
    pedidos: 0,
    clientes: 0,
    ganancia: 0,
    mesasDisponibles: 0,
    mesasOcupadas: 0,
    mesasReservadas: 0
};

// Actualizar estadísticas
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

// Inicializar Dashboard
document.addEventListener("DOMContentLoaded", () => {

    mostrarFecha();

    actualizarDashboard(datosDashboard);

});
