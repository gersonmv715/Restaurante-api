
package com.example.demo.service;

import com.example.demo.Dto.ReporteResumenDTO;
import com.example.demo.Dto.VentaReporteDTO;
import com.example.demo.Dto.ProductoMasVendidoDTO;
import com.example.demo.entity.Venta;
import com.example.demo.repository.VentaRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ReporteService {

    private final VentaRepository ventaRepository;

    public ReporteService(VentaRepository ventaRepository) {
        this.ventaRepository = ventaRepository;
    }

    public ReporteResumenDTO obtenerResumen(
            LocalDate fechaInicio,
            LocalDate fechaFin
    ) {
        validarFechas(fechaInicio, fechaFin);

        LocalDateTime inicio = fechaInicio.atStartOfDay();
        LocalDateTime fin = fechaFin.plusDays(1).atStartOfDay();

        BigDecimal ingresos =
                ventaRepository.calcularIngresosPorPeriodo(inicio, fin);

        long cantidad =
                ventaRepository.contarVentasPorPeriodo(inicio, fin);

        if (ingresos == null) {
            ingresos = BigDecimal.ZERO;
        }

        BigDecimal promedio = cantidad > 0
                ? ingresos.divide(
                BigDecimal.valueOf(cantidad),
                2,
                RoundingMode.HALF_UP
        )
                : BigDecimal.ZERO;

        return new ReporteResumenDTO(
                ingresos,
                cantidad,
                promedio
        );
    }

    public List<VentaReporteDTO> obtenerVentasPorPeriodo(
            LocalDate fechaInicio,
            LocalDate fechaFin
    ) {
        validarFechas(fechaInicio, fechaFin);

        List<Venta> ventas = ventaRepository.buscarVentasPorPeriodo(
                fechaInicio.atStartOfDay(),
                fechaFin.plusDays(1).atStartOfDay()
        );

        return ventas.stream()
                .map(venta -> new VentaReporteDTO(
                        venta.getId(),
                        venta.getPedido().getId(),
                        venta.getCliente() != null
                                ? venta.getCliente().getNombre()
                                : "Consumidor final",
                        venta.getMetodoPago(),
                        venta.getTotal(),
                        venta.getFechaVenta()
                ))
                .toList();
    }

    public List<ProductoMasVendidoDTO> obtenerProductosMasVendidos(
            LocalDate fechaInicio,
            LocalDate fechaFin
    ) {
        validarFechas(fechaInicio, fechaFin);

        return ventaRepository.obtenerProductosMasVendidos(
                fechaInicio.atStartOfDay(),
                fechaFin.plusDays(1).atStartOfDay()
        );
    }

    private void validarFechas(
            LocalDate fechaInicio,
            LocalDate fechaFin
    ) {
        if (fechaInicio == null || fechaFin == null) {
            throw new IllegalArgumentException(
                    "Las fechas de inicio y fin son obligatorias."
            );
        }

        if (fechaInicio.isAfter(fechaFin)) {
            throw new IllegalArgumentException(
                    "La fecha inicial no puede ser posterior a la fecha final."
            );
        }
    }
}
