

package com.example.demo.controller;

import com.example.demo.Dto.ReporteResumenDTO;
import com.example.demo.Dto.VentaReporteDTO;
import com.example.demo.Dto.ProductoMasVendidoDTO;
import com.example.demo.service.ReporteService;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reportes")
@PreAuthorize("hasRole('ADMIN')")
public class ReporteController {

    private final ReporteService reporteService;

    public ReporteController(ReporteService reporteService) {
        this.reporteService = reporteService;
    }

    @GetMapping("/resumen")
    public ReporteResumenDTO obtenerResumen(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fechaInicio,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fechaFin
    ) {
        return reporteService.obtenerResumen(fechaInicio, fechaFin);
    }

    @GetMapping("/ventas")
    public List<VentaReporteDTO> obtenerVentas(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fechaInicio,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fechaFin
    ) {
        return reporteService.obtenerVentasPorPeriodo(
                fechaInicio,
                fechaFin
        );
    }

    @GetMapping("/productos-mas-vendidos")
    public List<ProductoMasVendidoDTO> obtenerProductosMasVendidos(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fechaInicio,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate fechaFin
    ) {
        return reporteService.obtenerProductosMasVendidos(
                fechaInicio,
                fechaFin
        );
    }
}
