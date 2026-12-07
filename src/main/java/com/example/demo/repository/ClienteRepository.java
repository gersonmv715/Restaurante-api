package com.example.demo.repository;

import com.example.demo.entity.Cliente;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClienteRepository extends JpaRepository<Cliente, Integer> {
    boolean existsByTipoDocumentoAndNumeroDocumento(String tipoDocumento, String numeroDocumento);
    boolean existsByTipoDocumentoAndNumeroDocumentoAndIdNot(String tipoDocumento, String numeroDocumento, int id);
    List<Cliente> findByNumeroDocumento(String numeroDocumento);
    List<Cliente> findByNombreContainingIgnoreCase(String nombre);
}