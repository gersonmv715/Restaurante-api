
package com.example.demo.Dto;

import java.math.BigDecimal;

public record PedidoDetalleDTO(
        int productoId,
        String nombreProducto,
        int cantidad,
        BigDecimal precioUnitario,
        BigDecimal subtotal
) {}
