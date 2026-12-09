package com.example.demo.Dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record VentaReporteDTO(
        Integer id,
        Integer pedidoId,
        String cliente,
        String metodoPago,
        BigDecimal total,
        LocalDateTime fechaVenta
) {}