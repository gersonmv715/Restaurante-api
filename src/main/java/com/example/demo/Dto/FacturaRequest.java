package com.example.demo.Dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record FacturaRequest(
        @Positive(message = "El cliente es obligatorio") int clienteId,
        Integer mesaId,
        @Size(max = 30) String formaPago,
        @Size(max = 30) String medioPago,
        @PositiveOrZero(message = "La propina no puede ser negativa") BigDecimal propina,
        @NotEmpty(message = "La factura debe tener al menos un detalle") @Valid List<DetalleRequest> detalles) {

    public record DetalleRequest(
            @Positive(message = "El producto es obligatorio") int productoId,
            @NotNull(message = "La cantidad es obligatoria")
            @DecimalMin(value = "0.01", message = "La cantidad debe ser mayor a 0") BigDecimal cantidad,
            @PositiveOrZero BigDecimal descuento,
            @PositiveOrZero BigDecimal porcentajeIva,
            @PositiveOrZero BigDecimal porcentajeImpoconsumo) {
    }
}