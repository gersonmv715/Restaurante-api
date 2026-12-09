
package com.example.demo.controller;

import com.example.demo.Dto.ConfiguracionDTO;
import com.example.demo.service.ConfiguracionService;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/configuracion")
@PreAuthorize("hasRole('ADMIN')")
public class ConfiguracionController {

    private final ConfiguracionService service;

    public ConfiguracionController(ConfiguracionService service) {
        this.service = service;
    }

    @GetMapping
    public ConfiguracionDTO obtenerConfiguracion() {
        return service.obtenerConfiguracion();
    }

    @PutMapping
    public ConfiguracionDTO guardarConfiguracion(
            @RequestBody ConfiguracionDTO datos
    ) {
        return service.guardarConfiguracion(datos);
    }
}

