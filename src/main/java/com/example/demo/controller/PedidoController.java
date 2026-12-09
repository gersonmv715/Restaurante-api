

package com.example.demo.controller;

import com.example.demo.Dto.PedidoDTO;
import com.example.demo.entity.Pedido;
import com.example.demo.service.PedidoService;
import com.example.demo.service.PedidoService.DetalleSolicitud;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/pedidos")
public class PedidoController {

    private final PedidoService pedidoService;

    public PedidoController(PedidoService pedidoService) {
        this.pedidoService = pedidoService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MESERO')")
    public Pedido crear(
            @Valid @RequestBody CrearPedidoRequest datos,
            Authentication authentication) {

        String correoMesero = authentication.getName();

        return pedidoService.crearPedido(
                datos.mesaId(),
                correoMesero,
                datos.productos()
        );
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MESERO', 'COCINA')")
    public List<PedidoDTO> listar() {
        return pedidoService.listarPedidos();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MESERO', 'COCINA')")
    public PedidoDTO buscar(@PathVariable int id) {
        return pedidoService.buscarPorId(id);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('ADMIN', 'MESERO', 'COCINA')")
    public Pedido cambiarEstado(
            @PathVariable int id,
            @RequestBody CambiarEstadoRequest datos,
            Authentication authentication) {

        String rol = authentication.getAuthorities()
                .stream()
                .map(authority -> authority.getAuthority())
                .filter(authority -> authority.startsWith("ROLE_"))
                .findFirst()
                .orElse("");

        String estado = datos.estado();

        if (estado == null || estado.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El estado es obligatorio."
            );
        }

        estado = estado.trim().toUpperCase();

        if (estado.equals("PAGADO")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Para cobrar un pedido debes registrar la venta desde /api/ventas."
            );
        }

        if (rol.equals("ROLE_COCINA")
                && !estado.equals("EN_PREPARACION")
                && !estado.equals("LISTO")) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Cocina solo puede cambiar pedidos a preparación o listo."
            );
        }

        if (rol.equals("ROLE_MESERO")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "El mesero debe registrar el cobro desde el módulo de ventas."
            );
        }

        return pedidoService.cambiarEstado(id, estado);
    }

    public record CrearPedidoRequest(
            @Min(1) int mesaId,
            @NotEmpty List<DetalleSolicitud> productos
    ) {}

    public record CambiarEstadoRequest(String estado) {}
}
