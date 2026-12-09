
package com.example.demo.Dto;

public record UsuarioResponse(
        int id,
        String nombre,
        String correo,
        String rol,
        boolean habilitado
) {
}
