
package com.example.demo.repository;

import com.example.demo.entity.Venta;
import com.example.demo.Dto.ProductoMasVendidoDTO;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VentaRepository extends JpaRepository<Venta, Integer> {

    Optional<Venta> findByPedido_Id(int pedidoId);

    boolean existsByPedido_Id(int pedidoId);

    List<Venta> findByFechaVentaBetween(
            LocalDateTime inicio,
            LocalDateTime fin
    );

    List<Venta> findAllByOrderByFechaVentaDesc();

    @EntityGraph(attributePaths = {
            "pedido",
            "pedido.detalles",
            "pedido.detalles.producto",
            "pedido.mesa",
            "pedido.mesero",
            "cliente"
    })
    @Query("SELECT DISTINCT v FROM Venta v WHERE v.id = :id")
    Optional<Venta> buscarVentaCompletaPorId(@Param("id") int id);

    @EntityGraph(attributePaths = {
            "pedido",
            "pedido.detalles",
            "pedido.detalles.producto",
            "pedido.mesa",
            "pedido.mesero",
            "cliente"
    })
    @Query("SELECT DISTINCT v FROM Venta v ORDER BY v.fechaVenta DESC")
    List<Venta> listarVentasCompletas();

    // Ventas registradas dentro de un período.
    @Query("""
        SELECT v
        FROM Venta v
        WHERE v.fechaVenta >= :inicio
          AND v.fechaVenta < :fin
        ORDER BY v.fechaVenta DESC
    """)
    List<Venta> buscarVentasPorPeriodo(
            @Param("inicio") LocalDateTime inicio,
            @Param("fin") LocalDateTime fin
    );

    // Total de ingresos de un período.
    @Query("""
        SELECT COALESCE(SUM(v.total), 0)
        FROM Venta v
        WHERE v.fechaVenta >= :inicio
          AND v.fechaVenta < :fin
    """)
    BigDecimal calcularIngresosPorPeriodo(
            @Param("inicio") LocalDateTime inicio,
            @Param("fin") LocalDateTime fin
    );

    // Cantidad de ventas de un período.
    @Query("""
        SELECT COUNT(v)
        FROM Venta v
        WHERE v.fechaVenta >= :inicio
          AND v.fechaVenta < :fin
    """)
    long contarVentasPorPeriodo(
            @Param("inicio") LocalDateTime inicio,
            @Param("fin") LocalDateTime fin
    );

    // Productos más vendidos dentro de un período.
    @Query("""
        SELECT new com.example.demo.Dto.ProductoMasVendidoDTO(
            p.nombre,
            SUM(d.cantidad),
            SUM(d.subtotal)
        )
        FROM Venta v
        JOIN v.pedido pedido
        JOIN pedido.detalles d
        JOIN d.producto p
        WHERE v.fechaVenta >= :inicio
          AND v.fechaVenta < :fin
        GROUP BY p.id, p.nombre
        ORDER BY SUM(d.cantidad) DESC
    """)
    List<ProductoMasVendidoDTO> obtenerProductosMasVendidos(
            @Param("inicio") LocalDateTime inicio,
            @Param("fin") LocalDateTime fin
    );
}
