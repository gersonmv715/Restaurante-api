package com.example.demo.Dto;

public record AuthResponse(
        String token,
        String tipo,
        String nombre,
        String correo,
        String rol) {
}
