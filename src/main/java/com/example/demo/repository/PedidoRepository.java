
package com.example.demo.repository;

import com.example.demo.entity.Pedido;
import java.util.List;
import java.util.Collection;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoRepository extends JpaRepository<Pedido, Integer> {

    List<Pedido> findByMesa_IdOrderByFechaCreacionDesc(int mesaId);

    List<Pedido> findByEstadoIgnoreCase(String estado);

    long countByMesa_IdAndEstadoNotIn(
            int mesaId,
            Collection<String> estados
    );
}
