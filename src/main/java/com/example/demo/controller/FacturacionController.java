
package com.example.demo.controller;

import com.example.demo.Dto.ComprobanteVentaDTO;
import com.example.demo.service.VentaService;

import jakarta.validation.constraints.Min;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/facturacion")
@PreAuthorize("hasAnyRole('ADMIN', 'MESERO')")
@Validated
public class FacturacionController {

    private final VentaService ventaService;

    public FacturacionController(VentaService ventaService) {
        this.ventaService = ventaService;
    }

    // CONSULTAR COMPROBANTE DE UNA VENTA
    @GetMapping("/{ventaId}")
    public ComprobanteVentaDTO obtenerComprobante(
            @PathVariable @Min(1) int ventaId) {

        return ventaService.obtenerComprobante(ventaId);
    }

    // CONSULTAR HISTORIAL DE COMPROBANTES
    @GetMapping
    public List<ComprobanteVentaDTO> listarComprobantes() {

        return ventaService.listarComprobantes();
    }
}
