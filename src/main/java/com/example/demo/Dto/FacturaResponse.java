package com.example.demo.Dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record FacturaResponse(
        int id,
        int resolucionId,
        String prefijo,
        int numero,
        LocalDateTime fechaEmision,
        int clienteId,
        String clienteNombre,
        Integer mesaId,
        String formaPago,
        String medioPago,
        BigDecimal subtotal,
        BigDecimal totalDescuento,
        BigDecimal totalIva,
        BigDecimal totalImpoconsumo,
        BigDecimal propina,
        BigDecimal total,
        String cufe,
        String estadoDian,
        List<DetalleResponse> detalles) {

    public record DetalleResponse(
            int id,
            Integer productoId,
            String descripcion,
            BigDecimal cantidad,
            BigDecimal valorUnitario,
            BigDecimal descuento,
            BigDecimal porcentajeIva,
            BigDecimal porcentajeImpoconsumo,
            BigDecimal totalLinea) {
    }
}