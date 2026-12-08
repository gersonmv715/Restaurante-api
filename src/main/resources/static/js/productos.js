
// Consultar productos desde Spring Boot
async function cargarProductos() {

    const tabla = document.getElementById("listaProductos");
    const total = document.getElementById("totalProductos");

    try {

        const respuesta = await fetch("/api/productos");

        if (!respuesta.ok) {
            throw new Error("No se pudieron consultar los productos");
        }

        const productos = await respuesta.json();

        // Mostrar cantidad de productos
        total.textContent = `Total de productos: ${productos.length}`;

        // Limpiar tabla
        tabla.innerHTML = "";

        // Mostrar cada producto
        productos.forEach(producto => {

            const fila = document.createElement("tr");

            fila.innerHTML = `
                <td>${producto.id}</td>
                <td>${producto.nombre}</td>
                <td>${producto.descripcion}</td>
                <td>${producto.categoria}</td>
                <td>${formatoMoneda(producto.precio)}</td>
                <td>
                    <span class="${producto.disponible ? 'disponible' : 'no-disponible'}">
                        ${producto.disponible ? 'Disponible' : 'Agotado'}
                    </span>
                </td>
            `;

            tabla.appendChild(fila);

        });

    } catch (error) {

        console.error("Error:", error);

        total.textContent = "Error al cargar los productos";

        tabla.innerHTML = `
            <tr>
                <td colspan="6">
                    No fue posible conectar con el servidor.
                </td>
            </tr>
        `;
    }
}

// Formato de pesos colombianos
function formatoMoneda(valor) {

    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(valor);

}

// Ejecutar al cargar la página
document.addEventListener("DOMContentLoaded", cargarProductos);
