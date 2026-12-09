
package com.example.demo.Dto;

import java.math.BigDecimal;

public record ProductoMasVendidoDTO(
        String nombre,
        Long cantidadVendida,
        BigDecimal ingresos
) {}
