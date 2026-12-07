package com.example.demo.service;

import com.example.demo.entity.Resolucion;
import com.example.demo.exception.DatosInvalidosException;
import com.example.demo.exception.RecursoNoEncontradoException;
import com.example.demo.repository.ResolucionRepository;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ResolucionService {

    private final ResolucionRepository resolucionRepository;

    public ResolucionService(ResolucionRepository resolucionRepository) {
        this.resolucionRepository = resolucionRepository;
    }

    public List<Resolucion> listar() {
        return resolucionRepository.findAll();
    }

    public List<Resolucion> vigentes() {
        LocalDate hoy = LocalDate.now();
        return resolucionRepository
                .findByActivaTrueAndFechaInicioLessThanEqualAndFechaFinGreaterThanEqual(hoy, hoy);
    }

    public Resolucion buscarPorId(int id) {
        return resolucionRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la resolución con id " + id));
    }

    public Resolucion crear(Resolucion resolucion) {
        validar(resolucion);
        resolucion.setId(0);
        return resolucionRepository.save(resolucion);
    }

    public Resolucion actualizar(int id, Resolucion datos) {
        Resolucion resolucion = buscarPorId(id);
        validar(datos);
        resolucion.setNumeroResolucion(datos.getNumeroResolucion());
        resolucion.setPrefijo(datos.getPrefijo());
        resolucion.setRangoDesde(datos.getRangoDesde());
        resolucion.setRangoHasta(datos.getRangoHasta());
        resolucion.setFechaInicio(datos.getFechaInicio());
        resolucion.setFechaFin(datos.getFechaFin());
        resolucion.setActiva(datos.getActiva());
        // La clave técnica no sale en las respuestas, así que solo se cambia si llega una nueva
        if (datos.getClaveTecnica() != null && !datos.getClaveTecnica().isBlank()) {
            resolucion.setClaveTecnica(datos.getClaveTecnica());
        }
        return resolucionRepository.save(resolucion);
    }

    public void eliminar(int id) {
        buscarPorId(id);
        resolucionRepository.deleteById(id); // si tiene facturas, el handler responde 409
    }

    private void validar(Resolucion r) {
        if (r.getRangoDesde() > r.getRangoHasta()) {
            throw new DatosInvalidosException("El rango inicial no puede ser mayor al final.");
        }
        if (r.getFechaFin().isBefore(r.getFechaInicio())) {
            throw new DatosInvalidosException("La fecha de fin no puede ser anterior a la de inicio.");
        }
    }
}
