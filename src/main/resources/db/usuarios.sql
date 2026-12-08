-- Ejecutar manualmente contra la base de datos (ddl-auto=validate no crea tablas).
-- Requiere que la tabla `roles` ya exista.

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(120) NOT NULL,
    password VARCHAR(255) NOT NULL,
    rol_id INT NOT NULL,
    habilitado TINYINT(1) NOT NULL DEFAULT 1,
    UNIQUE KEY uk_usuarios_correo (correo),
    CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles (id)
);
