package com.example.demo.controller;

import com.example.demo.entity.Resolucion;
import com.example.demo.service.ResolucionService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Resoluciones", description = "Resoluciones de facturación")
@RestController
@RequestMapping("/api/resoluciones")
public class ResolucionController {

    private final ResolucionService resolucionService;

    public ResolucionController(ResolucionService resolucionService) {
        this.resolucionService = resolucionService;
    }

    @GetMapping
    public List<Resolucion> listar() {
        return resolucionService.listar();
    }

    @GetMapping("/vigentes")
    public List<Resolucion> vigentes() {
        return resolucionService.vigentes();
    }

    @GetMapping("/{id}")
    public Resolucion obtener(@PathVariable int id) {
        return resolucionService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Resolucion crear(@Valid @RequestBody Resolucion resolucion) {
        return resolucionService.crear(resolucion);
    }

    @PutMapping("/{id}")
    public Resolucion actualizar(@PathVariable int id, @Valid @RequestBody Resolucion resolucion) {
        return resolucionService.actualizar(id, resolucion);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable int id) {
        resolucionService.eliminar(id);
    }
}