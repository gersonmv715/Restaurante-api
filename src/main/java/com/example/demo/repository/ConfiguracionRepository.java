
package com.example.demo.repository;

import com.example.demo.entity.Configuracion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ConfiguracionRepository
        extends JpaRepository<Configuracion, Integer> {

    Optional<Configuracion> findFirstByOrderByIdAsc();
}
