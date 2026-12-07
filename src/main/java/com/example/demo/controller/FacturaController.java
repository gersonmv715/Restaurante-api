package com.example.demo.controller;

import com.example.demo.Dto.FacturaRequest;
import com.example.demo.Dto.FacturaResponse;
import com.example.demo.service.FacturaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Facturas", description = "Emisión y consulta de facturas")
@RestController
@RequestMapping("/api/facturas")
public class FacturaController {

    private final FacturaService facturaService;

    public FacturaController(FacturaService facturaService) {
        this.facturaService = facturaService;
    }

    @Operation(summary = "Listar facturas (opcional: filtrar por cliente)")
    @GetMapping
    public List<FacturaResponse> listar(@RequestParam(required = false) Integer clienteId) {
        return facturaService.listar(clienteId);
    }

    @Operation(summary = "Obtener una factura con sus detalles")
    @GetMapping("/{id}")
    public FacturaResponse obtener(@PathVariable int id) {
        return facturaService.buscarPorId(id);
    }

    @Operation(summary = "Emitir una factura: asigna consecutivo y calcula totales")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FacturaResponse crear(@Valid @RequestBody FacturaRequest request) {
        return facturaService.crear(request);
    }
}