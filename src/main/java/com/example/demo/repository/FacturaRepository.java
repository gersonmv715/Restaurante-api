package com.example.demo.repository;

import com.example.demo.entity.Factura;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FacturaRepository extends JpaRepository<Factura, Integer> {

    @Query("select max(f.numero) from Factura f where f.resolucion.id = :resolucionId")
    Integer maxNumero(@Param("resolucionId") int resolucionId);

    List<Factura> findByCliente_Id(int clienteId);
}