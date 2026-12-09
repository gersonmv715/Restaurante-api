
package com.example.demo.Dto;

import java.math.BigDecimal;

public record ConfiguracionDTO(
        String nombreRestaurante,
        String direccion,
        String telefono,
        String correo,
        String identificacionTributaria,
        String moneda,
        BigDecimal impuesto
) {
}
