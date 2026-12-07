package com.example.demo.repository;

import com.example.demo.entity.Resolucion;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ResolucionRepository extends JpaRepository<Resolucion, Integer> {

    List<Resolucion> findByActivaTrueAndFechaInicioLessThanEqualAndFechaFinGreaterThanEqual(
            LocalDate desde, LocalDate hasta);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Resolucion r where r.id = :id")
    Optional<Resolucion> findByIdForUpdate(@Param("id") int id);
}