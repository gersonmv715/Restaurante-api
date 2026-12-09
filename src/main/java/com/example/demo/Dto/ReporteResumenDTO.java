
package com.example.demo.Dto;

import java.math.BigDecimal;

public record ReporteResumenDTO(
        BigDecimal ingresosTotales,
        long cantidadVentas,
        BigDecimal promedioVenta
) {}
