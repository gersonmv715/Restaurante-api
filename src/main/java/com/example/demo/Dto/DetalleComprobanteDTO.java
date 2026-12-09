
package com.example.demo.Dto;

import java.math.BigDecimal;

public record DetalleComprobanteDTO(
        String productoNombre,
        int cantidad,
        BigDecimal precioUnitario,
        BigDecimal subtotal
) {
}
