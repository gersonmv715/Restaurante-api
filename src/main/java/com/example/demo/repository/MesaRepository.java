package com.example.demo.repository;

import com.example.demo.entity.Mesa;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MesaRepository extends JpaRepository<Mesa, Integer> {
    boolean existsByCodigoIgnoreCase(String codigo);
    boolean existsByCodigoIgnoreCaseAndIdNot(String codigo, int id);
    List<Mesa> findByZonaIgnoreCase(String zona);
    List<Mesa> findByEstadoIgnoreCase(String estado);
}