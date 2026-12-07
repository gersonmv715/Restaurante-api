package com.example.demo.repository;

import com.example.demo.entity.Resolucion;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResolucionRepository extends JpaRepository<Resolucion, Integer> {

    // Activas y vigentes en una fecha (la usaremos al facturar)
    List<Resolucion> findByActivaTrueAndFechaInicioLessThanEqualAndFechaFinGreaterThanEqual(
            LocalDate desde, LocalDate hasta);
}