
package com.example.demo.service;

import com.example.demo.Dto.ConfiguracionDTO;
import com.example.demo.entity.Configuracion;
import com.example.demo.repository.ConfiguracionRepository;

import java.math.BigDecimal;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ConfiguracionService {

    private final ConfiguracionRepository repository;

    public ConfiguracionService(ConfiguracionRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public ConfiguracionDTO obtenerConfiguracion() {
        Configuracion configuracion = repository
                .findFirstByOrderByIdAsc()
                .orElse(null);

        if (configuracion == null) {
            return new ConfiguracionDTO(
                    "Donde Alfredo",
                    "",
                    "",
                    "",
                    "",
                    "COP",
                    BigDecimal.ZERO
            );
        }

        return convertirDTO(configuracion);
    }

    public ConfiguracionDTO guardarConfiguracion(
            ConfiguracionDTO datos
    ) {

        if (datos == null
                || datos.nombreRestaurante() == null
                || datos.nombreRestaurante().isBlank()) {
            throw new IllegalArgumentException(
                    "El nombre del restaurante es obligatorio."
            );
        }

        String moneda = datos.moneda() == null
                ? "COP"
                : datos.moneda().trim().toUpperCase();

        if (!moneda.matches("[A-Z]{3}")) {
            throw new IllegalArgumentException(
                    "La moneda debe tener un código de tres letras."
            );
        }

        BigDecimal impuesto = datos.impuesto() == null
                ? BigDecimal.ZERO
                : datos.impuesto();

        if (impuesto.compareTo(BigDecimal.ZERO) < 0
                || impuesto.compareTo(new BigDecimal("100")) > 0) {
            throw new IllegalArgumentException(
                    "El impuesto debe estar entre 0 y 100."
            );
        }

        Configuracion configuracion = repository
                .findFirstByOrderByIdAsc()
                .orElseGet(Configuracion::new);

        configuracion.setNombreRestaurante(
                datos.nombreRestaurante().trim()
        );
        configuracion.setDireccion(datos.direccion());
        configuracion.setTelefono(datos.telefono());
        configuracion.setCorreo(datos.correo());
        configuracion.setIdentificacionTributaria(
                datos.identificacionTributaria()
        );
        configuracion.setMoneda(moneda);
        configuracion.setImpuesto(impuesto);

        return convertirDTO(repository.save(configuracion));
    }

    private ConfiguracionDTO convertirDTO(
            Configuracion configuracion
    ) {
        return new ConfiguracionDTO(
                configuracion.getNombreRestaurante(),
                configuracion.getDireccion(),
                configuracion.getTelefono(),
                configuracion.getCorreo(),
                configuracion.getIdentificacionTributaria(),
                configuracion.getMoneda(),
                configuracion.getImpuesto()
        );
    }
}
