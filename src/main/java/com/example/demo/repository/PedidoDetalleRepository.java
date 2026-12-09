
package com.example.demo.repository;

import com.example.demo.entity.PedidoDetalle;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoDetalleRepository
        extends JpaRepository<PedidoDetalle, Integer> {
}
