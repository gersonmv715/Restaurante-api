
package com.example.demo.Dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record VentaDTO(
        int id,
        PedidoResumenDTO pedido,
        ClienteResumenDTO cliente,
        String tipoCliente,
        String metodoPago,
        BigDecimal total,
        LocalDateTime fechaVenta
) {

    public record PedidoResumenDTO(
            int id
    ) {}

    public record ClienteResumenDTO(
            int id,
            String nombre
    ) {}
}
