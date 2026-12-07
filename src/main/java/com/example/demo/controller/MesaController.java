package com.example.demo.controller;

import com.example.demo.entity.Mesa;
import com.example.demo.service.MesaService;
import io.swagger.v3.oas.annotations.tags.Tag;   // <-- 1. NUEVO: el import
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Mesas", description = "Gestión de mesas del restaurante")   // <-- 2. NUEVO: encima de @RestController
@RestController
@RequestMapping("/api/mesas")
public class MesaController {

    private final MesaService mesaService;

    public MesaController(MesaService mesaService) {
        this.mesaService = mesaService;
    }

    @GetMapping
    public List<Mesa> listar(@RequestParam(required = false) String zona,
                             @RequestParam(required = false) String estado) {
        return mesaService.listar(zona, estado);
    }

    @GetMapping("/{id}")
    public Mesa obtener(@PathVariable int id) {
        return mesaService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mesa crear(@Valid @RequestBody Mesa mesa) {
        return mesaService.crear(mesa);
    }

    @PutMapping("/{id}")
    public Mesa actualizar(@PathVariable int id, @Valid @RequestBody Mesa mesa) {
        return mesaService.actualizar(id, mesa);
    }

    // Para el estado de la mesa: {"estado": "ocupada"}
    @PatchMapping("/{id}/estado")
    public Mesa cambiarEstado(@PathVariable int id, @RequestBody Map<String, String> body) {
        return mesaService.cambiarEstado(id, body.get("estado"));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable int id) {
        mesaService.eliminar(id);
    }
}