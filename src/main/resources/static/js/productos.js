

document.addEventListener("DOMContentLoaded", () => {

    const API_PRODUCTOS = "/api/productos";
    const token = sessionStorage.getItem("token");

    const tabla = document.getElementById("listaProductos");
    const total = document.getElementById("totalProductos");
    const modal = document.getElementById("modalProducto");
    const formulario = document.getElementById("formProducto");

    const btnAgregar = document.getElementById("btnAgregarProducto");
    const btnCerrar = document.getElementById("btnCerrarModal");
    const btnCancelar = document.getElementById("btnCancelarProducto");

    const campoNombre = document.getElementById("nombreProducto");
    const campoDescripcion = document.getElementById("descripcionProducto");
    const campoPrecio = document.getElementById("precioProducto");
    const campoCategoria = document.getElementById("categoriaProducto");
    const campoDisponible = document.getElementById("disponibleProducto");

    const botonGuardar = formulario?.querySelector('button[type="submit"]');
    const tituloModal = modal?.querySelector("h2, h3");

    let productoEditando = null;

    if (!tabla || !total || !modal || !formulario ||
        !btnAgregar || !btnCerrar || !btnCancelar ||
        !campoNombre || !campoDescripcion || !campoPrecio ||
        !campoCategoria || !campoDisponible || !botonGuardar) {

        console.error("Faltan elementos HTML en el módulo de productos.");
        return;
    }

    if (!token) {
        alert("Tu sesión ha expirado. Inicia sesión nuevamente.");
        window.location.href = "login.html";
        return;
    }

    // =====================================
    // PETICIONES AL BACKEND
    // =====================================

    async function peticion(url, opciones = {}) {

        const respuesta = await fetch(url, {
            ...opciones,
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
                ...opciones.headers
            }
        });

        if (!respuesta.ok) {
            const mensaje = await respuesta.text();
            throw new Error(mensaje || `Error HTTP ${respuesta.status}`);
        }

        if (respuesta.status === 204) {
            return null;
        }

        const texto = await respuesta.text();
        return texto ? JSON.parse(texto) : null;
    }

    // =====================================
    // MODAL
    // =====================================

    function abrirModal(producto = null) {

        formulario.reset();
        productoEditando = producto ? producto.id : null;

        if (producto) {
            campoNombre.value = producto.nombre || "";
            campoDescripcion.value = producto.descripcion || "";
            campoPrecio.value = producto.precio ?? "";
            campoCategoria.value = producto.categoria || "";
            campoDisponible.value = String(producto.disponible);

            if (tituloModal) tituloModal.textContent = "Editar producto";
            botonGuardar.textContent = "Actualizar producto";

        } else {
            if (tituloModal) tituloModal.textContent = "Nuevo producto";
            botonGuardar.textContent = "Guardar producto";
            campoDisponible.value = "true";
        }

        modal.classList.add("activo");
    }

    function cerrarModal() {
        modal.classList.remove("activo");
        formulario.reset();
        productoEditando = null;
    }

    btnAgregar.addEventListener("click", () => abrirModal());
    btnCerrar.addEventListener("click", cerrarModal);
    btnCancelar.addEventListener("click", cerrarModal);

    modal.addEventListener("click", (event) => {
        if (event.target === modal) cerrarModal();
    });

    // =====================================
    // FORMATO DE MONEDA
    // =====================================

    function formatoMoneda(valor) {
        return new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0
        }).format(Number(valor) || 0);
    }

    // =====================================
    // LISTAR PRODUCTOS
    // =====================================

    async function cargarProductos() {

        try {
            const productos = await peticion(API_PRODUCTOS);

            total.textContent = `Total de productos: ${productos.length}`;
            tabla.innerHTML = "";

            if (productos.length === 0) {
                tabla.innerHTML =
                    '<tr><td colspan="7">No hay productos registrados.</td></tr>';
                return;
            }

            productos.forEach(producto => {

                const fila = document.createElement("tr");

                const datos = [
                    producto.id,
                    producto.nombre,
                    producto.descripcion || "Sin descripción",
                    producto.categoria,
                    formatoMoneda(producto.precio)
                ];

                datos.forEach(dato => {
                    const celda = document.createElement("td");
                    celda.textContent = dato;
                    fila.appendChild(celda);
                });

                // Estado
                const celdaEstado = document.createElement("td");
                const estado = document.createElement("span");

                estado.className = producto.disponible
                    ? "disponible"
                    : "no-disponible";

                estado.textContent = producto.disponible
                    ? "Disponible"
                    : "Agotado";

                celdaEstado.appendChild(estado);
                fila.appendChild(celdaEstado);

                // Acciones
                const celdaAcciones = document.createElement("td");

                const btnEditar = document.createElement("button");
                btnEditar.type = "button";
                btnEditar.textContent = "Editar";
                btnEditar.className = "btn-editar";

                btnEditar.addEventListener("click", () => {
                    abrirModal(producto);
                });

                const btnEstado = document.createElement("button");
                btnEstado.type = "button";
                btnEstado.textContent = producto.disponible
                    ? "Agotar"
                    : "Activar";
                btnEstado.className = "btn-estado";

                btnEstado.addEventListener("click", () => {
                    cambiarDisponibilidad(producto);
                });

                const btnEliminar = document.createElement("button");
                btnEliminar.type = "button";
                btnEliminar.textContent = "Eliminar";
                btnEliminar.className = "btn-eliminar";

                btnEliminar.addEventListener("click", () => {
                    eliminarProducto(producto);
                });

                celdaAcciones.append(btnEditar, btnEstado, btnEliminar);
                fila.appendChild(celdaAcciones);

                tabla.appendChild(fila);
            });

        } catch (error) {
            console.error("Error al cargar productos:", error);
            total.textContent = "Error al cargar los productos";
            tabla.innerHTML =
                '<tr><td colspan="7">No fue posible cargar los productos.</td></tr>';
        }
    }

    // =====================================
    // REGISTRAR Y EDITAR
    // =====================================

    formulario.addEventListener("submit", async (event) => {

        event.preventDefault();

        const producto = {
            nombre: campoNombre.value.trim(),
            descripcion: campoDescripcion.value.trim(),
            precio: Number(campoPrecio.value),
            categoria: campoCategoria.value.trim().toLowerCase(),
            disponible: campoDisponible.value === "true"
        };

        const categoriasPermitidas = [
            "plato",
            "bebida",
            "postre",
            "acompañantes"
        ];

        if (!producto.nombre ||
            !categoriasPermitidas.includes(producto.categoria) ||
            !Number.isFinite(producto.precio) ||
            producto.precio <= 0) {

            alert("Verifica el nombre, la categoría y el precio.");
            return;
        }

        botonGuardar.disabled = true;
        botonGuardar.textContent = "Guardando...";

        try {

            const editando = productoEditando !== null;

            const url = editando
                ? `${API_PRODUCTOS}/${productoEditando}`
                : API_PRODUCTOS;

            await peticion(url, {
                method: editando ? "PUT" : "POST",
                body: JSON.stringify(producto)
            });

            alert(editando
                ? "Producto actualizado correctamente."
                : "Producto registrado correctamente.");

            cerrarModal();
            await cargarProductos();

        } catch (error) {
            console.error("Error al guardar producto:", error);
            alert("No se pudo guardar el producto: " + error.message);

        } finally {
            botonGuardar.disabled = false;
            botonGuardar.textContent = productoEditando !== null
                ? "Actualizar producto"
                : "Guardar producto";
        }
    });

    // =====================================
    // CAMBIAR DISPONIBILIDAD
    // =====================================

    async function cambiarDisponibilidad(producto) {

        const nuevoEstado = !producto.disponible;

        try {

            await peticion(`${API_PRODUCTOS}/${producto.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    disponible: nuevoEstado
                })
            });

            await cargarProductos();

        } catch (error) {
            console.error("Error al cambiar disponibilidad:", error);
            alert("No se pudo cambiar el estado: " + error.message);
        }
    }

    // =====================================
    // ELIMINAR PRODUCTO
    // =====================================

    async function eliminarProducto(producto) {

        const confirmar = confirm(
            `¿Estás seguro de eliminar "${producto.nombre}"?`
        );

        if (!confirmar) return;

        try {

            await peticion(`${API_PRODUCTOS}/${producto.id}`, {
                method: "DELETE"
            });

            alert("Producto eliminado correctamente.");
            await cargarProductos();

        } catch (error) {
            console.error("Error al eliminar producto:", error);
            alert("No se pudo eliminar el producto: " + error.message);
        }
    }

    // =====================================
    // INICIAR
    // =====================================

    cargarProductos();

});


