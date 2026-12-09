
package com.example.demo.Dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ComprobanteVentaDTO(
        int ventaId,
        int pedidoId,
        LocalDateTime fechaVenta,
        ClienteComprobanteDTO cliente,
        String tipoCliente,
        String metodoPago,
        BigDecimal total,
        List<DetalleComprobanteDTO> detalles
) {

    public record ClienteComprobanteDTO(
            int id,
            String nombre
    ) {
    }
}
