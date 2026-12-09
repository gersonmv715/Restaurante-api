
const API_LOGIN = "/api/auth/login";

const formulario = document.getElementById("formLogin");
const mensaje = document.getElementById("mensajeLogin");
const botonLogin = document.getElementById("btnLogin");

formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    const correo = document.getElementById("correoLogin").value.trim();
    const password = document.getElementById("passwordLogin").value;

    mensaje.textContent = "";
    botonLogin.disabled = true;
    botonLogin.textContent = "Ingresando...";

    try {
        const respuesta = await fetch(API_LOGIN, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                correo: correo,
                password: password
            })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                datos.message ||
                datos.mensaje ||
                "Correo o contraseña incorrectos."
            );
        }

        if (!datos.token) {
            throw new Error("El servidor no devolvió el token JWT.");
        }

        // Obtener y normalizar el rol
        const rol = String(datos.rol || datos.role || "")
            .toUpperCase()
            .replace(/^ROLE_/, "")
            .trim();

        if (!["ADMIN", "MESERO", "COCINA"].includes(rol)) {
            throw new Error("El usuario no tiene un rol autorizado.");
        }

        // Guardar información de la sesión
        sessionStorage.setItem("token", datos.token);
        sessionStorage.setItem("nombreUsuario", datos.nombre || "");
        sessionStorage.setItem("correoUsuario", datos.correo || "");
        sessionStorage.setItem("rolUsuario", rol);

        mensaje.textContent = "Inicio de sesión exitoso.";
        mensaje.style.color = "#0fdab5";

        // Redireccionar según el rol
        const paginas = {
            ADMIN: "index.html",
            MESERO: "meseros.html",
            COCINA: "cocina.html"
        };

        window.location.href = paginas[rol];

    } catch (error) {
        console.error("Error de inicio de sesión:", error);

        mensaje.textContent = error.message;
        mensaje.style.color = "#ff6b6b";

        sessionStorage.removeItem("token");
        sessionStorage.removeItem("nombreUsuario");
        sessionStorage.removeItem("correoUsuario");
        sessionStorage.removeItem("rolUsuario");

    } finally {
        botonLogin.disabled = false;
        botonLogin.textContent = "Iniciar sesión";
    }
});
