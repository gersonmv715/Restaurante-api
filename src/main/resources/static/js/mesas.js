
document.addEventListener("DOMContentLoaded", () => {

    // =========================================
    // CONFIGURACIÓN
    // =========================================

    const API_MESAS = "/api/mesas";

    const token = sessionStorage.getItem("token");
    const rolActual = sessionStorage.getItem("rolUsuario");

    const contenedorMesas = document.getElementById("contenedorMesas");
    const mensajeMesas = document.getElementById("mensajeMesas");

    const modalMesa = document.getElementById("modalMesa");
    const formMesa = document.getElementById("formMesa");

    const btnNuevaMesa = document.getElementById("btnNuevaMesa");
    const cerrarModalMesa = document.getElementById("cerrarModalMesa");
    const cancelarMesa = document.getElementById("cancelarMesa");

    const filtroZona = document.getElementById("filtroZona");
    const filtroEstado = document.getElementById("filtroEstado");

    let mesas = [];
    let mesaEditando = null;

    // =========================================
    // VALIDAR SESIÓN
    // =========================================

    if (!token) {
        window.location.replace("login.html");
        return;
    }

    // =========================================
    // PERFIL DEL USUARIO
    // =========================================

    function mostrarPerfil() {

        document.getElementById("nombreUsuario").textContent =
            sessionStorage.getItem("nombreUsuario") || "Usuario";

        document.getElementById("rolUsuario").textContent =
            rolActual || "Usuario";
    }

    // =========================================
    // PETICIONES HTTP
    // =========================================

    async function peticion(url, opciones = {}) {

        const respuesta = await fetch(url, {
            ...opciones,
            headers: {
                "Authorization": `Bearer ${token}`,
                ...(opciones.headers || {})
            }
        });

        if (respuesta.status === 204) {
            return null;
        }

        const texto = await respuesta.text();

        let datos = null;

        if (texto) {
            try {
                datos = JSON.parse(texto);
            } catch {
                datos = texto;
            }
        }

        if (!respuesta.ok) {

            const mensaje =
                typeof datos === "object" && datos !== null
                    ? datos.message || datos.mensaje || datos.error
                    : datos;

            throw new Error(
                mensaje || `Error en la solicitud. Código: ${respuesta.status}`
            );
        }

        return datos;
    }

    // =========================================
    // CARGAR MESAS
    // =========================================

    async function cargarMesas() {

        contenedorMesas.innerHTML = `
            <div class="mesas-cargando">
                Cargando mesas...
            </div>
        `;

        try {

            mesas = await peticion(API_MESAS) || [];

            actualizarEstadisticas();
            actualizarFiltroZonas();
            mostrarMesas();

            mensajeMesas.textContent = "";

        } catch (error) {

            console.error("Error al cargar mesas:", error);

            contenedorMesas.innerHTML = `
                <div class="mesas-cargando">
                    No se pudieron cargar las mesas.
                </div>
            `;

            mensajeMesas.textContent = error.message;
        }
    }

    // =========================================
    // ESTADÍSTICAS
    // =========================================

    function actualizarEstadisticas() {

        const disponibles = mesas.filter(
            mesa => normalizarEstado(mesa.estado) === "DISPONIBLE"
        ).length;

        const ocupadas = mesas.filter(
            mesa => normalizarEstado(mesa.estado) === "OCUPADA"
        ).length;

        document.getElementById("totalMesas").textContent =
            mesas.length;

        document.getElementById("mesasDisponibles").textContent =
            disponibles;

        document.getElementById("mesasOcupadas").textContent =
            ocupadas;
    }

    // =========================================
    // FILTRO DINÁMICO DE ZONAS
    // =========================================

    function actualizarFiltroZonas() {

        const zonaSeleccionada = filtroZona.value;

        const zonas = [...new Set(
            mesas
                .map(mesa => mesa.zona)
                .filter(zona => zona)
        )].sort();

        filtroZona.innerHTML = `
            <option value="">Todas las zonas</option>
        `;

        zonas.forEach(zona => {

            const opcion = document.createElement("option");

            opcion.value = zona;
            opcion.textContent = zona;

            filtroZona.appendChild(opcion);
        });

        if (zonas.includes(zonaSeleccionada)) {
            filtroZona.value = zonaSeleccionada;
        }
    }

    // =========================================
    // NORMALIZAR ESTADOS
    // =========================================

    function normalizarEstado(estado) {

        return String(estado || "")
            .trim()
            .toUpperCase();
    }

    function mostrarNombreEstado(estado) {

        const estadoNormalizado = normalizarEstado(estado);

        if (estadoNormalizado === "DISPONIBLE") {
            return "Disponible";
        }

        if (estadoNormalizado === "OCUPADA") {
            return "Ocupada";
        }

        return estado || "Sin estado";
    }

    // =========================================
    // PROTEGER TEXTO HTML
    // =========================================

    function escaparHTML(valor) {

        return String(valor ?? "").replace(/[&<>"']/g, caracter => {

            const caracteres = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return caracteres[caracter];
        });
    }

    // =========================================
    // MOSTRAR MESAS
    // =========================================

    function mostrarMesas() {

        const zona = filtroZona.value;
        const estado = filtroEstado.value;

        const mesasFiltradas = mesas.filter(mesa => {

            const coincideZona =
                !zona || mesa.zona === zona;

            const coincideEstado =
                !estado || normalizarEstado(mesa.estado) === estado;

            return coincideZona && coincideEstado;
        });

        contenedorMesas.innerHTML = "";

        if (mesasFiltradas.length === 0) {

            contenedorMesas.innerHTML = `
                <div class="mesas-cargando">
                    No se encontraron mesas con esos filtros.
                </div>
            `;

            return;
        }

        mesasFiltradas.forEach(mesa => {

            const estadoNormalizado = normalizarEstado(mesa.estado);

            const claseEstado =
                estadoNormalizado === "DISPONIBLE"
                    ? "disponible"
                    : estadoNormalizado === "OCUPADA"
                        ? "ocupada"
                        : "";

            const tarjeta = document.createElement("article");

            tarjeta.className = `mesa-card ${claseEstado}`;

            tarjeta.innerHTML = `

                <div class="mesa-icono">♨</div>

                <h3>${escaparHTML(mesa.codigo)}</h3>

                <p class="mesa-zona">
                    Zona: ${escaparHTML(mesa.zona)}
                </p>

                <span class="mesa-estado ${claseEstado}">
                    ${escaparHTML(mostrarNombreEstado(mesa.estado))}
                </span>

                <div class="mesa-acciones">

                    <button
                        type="button"
                        class="btn-mesa-editar"
                        data-accion="editar"
                        data-id="${mesa.id}">
                        Editar
                    </button>

                    <button
                        type="button"
                        class="btn-mesa-estado"
                        data-accion="estado"
                        data-id="${mesa.id}">
                        Cambiar estado
                    </button>

                    <button
                        type="button"
                        class="btn-mesa-eliminar"
                        data-accion="eliminar"
                        data-id="${mesa.id}">
                        Eliminar
                    </button>

                </div>
            `;

            contenedorMesas.appendChild(tarjeta);
        });
    }

    // =========================================
    // ABRIR MODAL
    // =========================================

    function abrirModal(mesa = null) {

        formMesa.reset();

        mesaEditando = mesa;

        document.getElementById("tituloModalMesa").textContent =
            mesa ? "Editar mesa" : "Registrar mesa";

        document.getElementById("guardarMesa").textContent =
            mesa ? "Guardar cambios" : "Guardar mesa";

        if (mesa) {

            document.getElementById("codigoMesa").value =
                mesa.codigo || "";

            document.getElementById("zonaMesa").value =
                mesa.zona || "";

            document.getElementById("estadoMesa").value =
                normalizarEstado(mesa.estado);

        } else {

            document.getElementById("estadoMesa").value =
                "DISPONIBLE";
        }

        modalMesa.classList.add("activo");
    }

    // =========================================
    // CERRAR MODAL
    // =========================================

    function cerrarFormularioMesa() {

        modalMesa.classList.remove("activo");

        formMesa.reset();

        mesaEditando = null;
    }

    btnNuevaMesa.addEventListener("click", () => {
        abrirModal();
    });

    cerrarModalMesa.addEventListener("click", cerrarFormularioMesa);

    cancelarMesa.addEventListener("click", cerrarFormularioMesa);

    modalMesa.addEventListener("click", event => {

        if (event.target === modalMesa) {
            cerrarFormularioMesa();
        }
    });

    // =========================================
    // REGISTRAR O ACTUALIZAR MESA
    // =========================================

    formMesa.addEventListener("submit", async event => {

        event.preventDefault();

        const boton = document.getElementById("guardarMesa");

        const datosMesa = {

            codigo: document.getElementById("codigoMesa").value.trim(),

            zona: document.getElementById("zonaMesa").value.trim(),

            estado: document.getElementById("estadoMesa").value
        };

        if (!datosMesa.codigo || !datosMesa.zona) {

            mensajeMesas.textContent =
                "Completa todos los campos obligatorios.";

            return;
        }

        const editando = mesaEditando !== null;

        const url = editando
            ? `${API_MESAS}/${mesaEditando.id}`
            : API_MESAS;

        boton.disabled = true;

        boton.textContent = editando
            ? "Guardando..."
            : "Registrando...";

        try {

            await peticion(url, {

                method: editando ? "PUT" : "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(datosMesa)
            });

            cerrarFormularioMesa();

            mensajeMesas.textContent = editando
                ? "Mesa actualizada correctamente."
                : "Mesa registrada correctamente.";

            await cargarMesas();

        } catch (error) {

            console.error("Error al guardar mesa:", error);

            mensajeMesas.textContent = error.message;

        } finally {

            boton.disabled = false;

            boton.textContent = mesaEditando
                ? "Guardar cambios"
                : "Guardar mesa";
        }
    });

    // =========================================
    // CAMBIAR ESTADO
    // =========================================

    async function cambiarEstado(id) {

        const mesa = mesas.find(m => m.id === id);

        if (!mesa) return;

        const estadoActual = normalizarEstado(mesa.estado);

        const nuevoEstado =
            estadoActual === "DISPONIBLE"
                ? "OCUPADA"
                : "DISPONIBLE";

        const confirmar = confirm(
            `¿Deseas cambiar la mesa ${mesa.codigo} a ${mostrarNombreEstado(nuevoEstado)}?`
        );

        if (!confirmar) return;

        try {

            await peticion(`${API_MESAS}/${id}/estado`, {

                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    estado: nuevoEstado
                })
            });

            mensajeMesas.textContent =
                "Estado de la mesa actualizado correctamente.";

            await cargarMesas();

        } catch (error) {

            console.error("Error al cambiar estado:", error);

            mensajeMesas.textContent = error.message;
        }
    }

    // =========================================
    // ELIMINAR MESA
    // =========================================

    async function eliminarMesa(id) {

        const mesa = mesas.find(m => m.id === id);

        if (!mesa) return;

        if (normalizarEstado(mesa.estado) === "OCUPADA") {

            mensajeMesas.textContent =
                "No se recomienda eliminar una mesa ocupada. Libérala primero.";

            return;
        }

        const confirmar = confirm(
            `¿Estás seguro de eliminar la mesa ${mesa.codigo}? Esta acción no se puede deshacer.`
        );

        if (!confirmar) return;

        try {

            await peticion(`${API_MESAS}/${id}`, {
                method: "DELETE"
            });

            mensajeMesas.textContent =
                "Mesa eliminada correctamente.";

            await cargarMesas();

        } catch (error) {

            console.error("Error al eliminar mesa:", error);

            mensajeMesas.textContent =
                error.message;
        }
    }

    // =========================================
    // EVENTOS DE LAS TARJETAS
    // =========================================

    contenedorMesas.addEventListener("click", event => {

        const boton = event.target.closest("button[data-accion]");

        if (!boton) return;

        const id = Number(boton.dataset.id);
        const accion = boton.dataset.accion;

        if (accion === "editar") {

            const mesa = mesas.find(m => m.id === id);

            if (mesa) abrirModal(mesa);
        }

        if (accion === "estado") {
            cambiarEstado(id);
        }

        if (accion === "eliminar") {
            eliminarMesa(id);
        }
    });

    // =========================================
    // FILTROS
    // =========================================

    filtroZona.addEventListener("change", mostrarMesas);

    filtroEstado.addEventListener("change", mostrarMesas);

    document.getElementById("btnActualizarMesas")
        .addEventListener("click", cargarMesas);

    // =========================================
    // CERRAR SESIÓN
    // =========================================

    window.cerrarSesion = function () {

        sessionStorage.clear();

        window.location.replace("login.html");
    };

    // =========================================
    // INICIAR MÓDULO
    // =========================================

    mostrarPerfil();

    cargarMesas();

});
