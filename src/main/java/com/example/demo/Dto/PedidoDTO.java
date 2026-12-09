
package com.example.demo.Dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PedidoDTO(
        int id,
        int mesaId,
        String codigoMesa,
        String zonaMesa,
        String nombreMesero,
        String estado,
        BigDecimal total,
        LocalDateTime fechaCreacion,
        List<PedidoDetalleDTO> detalles
) {}
