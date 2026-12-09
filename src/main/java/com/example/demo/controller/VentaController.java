
package com.example.demo.controller;

import com.example.demo.Dto.VentaDTO;
import com.example.demo.service.VentaService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ventas")
@PreAuthorize("hasAnyRole('ADMIN', 'MESERO')")
public class VentaController {

    private final VentaService ventaService;

    public VentaController(VentaService ventaService) {
        this.ventaService = ventaService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VentaDTO registrar(
            @Valid @RequestBody RegistrarVentaRequest datos) {

        return ventaService.registrarVenta(
                datos.pedidoId(),
                datos.clienteId(),
                datos.metodoPago()
        );
    }

    @GetMapping
    public List<VentaDTO> listar() {
        return ventaService.listarVentas();
    }

    @GetMapping("/{id}")
    public VentaDTO buscar(@PathVariable @Min(1) int id) {
        return ventaService.buscarPorId(id);
    }

    @GetMapping("/pedido/{pedidoId}")
    public VentaDTO buscarPorPedido(
            @PathVariable @Min(1) int pedidoId) {

        return ventaService.buscarPorPedido(pedidoId);
    }

    public record RegistrarVentaRequest(
            @Positive int pedidoId,
            Integer clienteId,
            @NotBlank String metodoPago
    ) {}
}
