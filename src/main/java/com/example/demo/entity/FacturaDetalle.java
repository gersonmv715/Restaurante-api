package com.example.demo.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "factura_detalle")
public class FacturaDetalle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "factura_id", nullable = false)
    private Factura factura;

    @Column(name = "producto_id")
    private Integer productoId;

    @Column(nullable = false, length = 200)
    private String descripcion;

    @Column(precision = 10, scale = 2, nullable = false)
    private BigDecimal cantidad;

    @Column(name = "valor_unitario", precision = 14, scale = 2, nullable = false)
    private BigDecimal valorUnitario;

    @Column(precision = 14, scale = 2)
    private BigDecimal descuento;

    @Column(name = "porcentaje_iva", precision = 5, scale = 2)
    private BigDecimal porcentajeIva;

    @Column(name = "porcentaje_impoconsumo", precision = 5, scale = 2)
    private BigDecimal porcentajeImpoconsumo;

    @Column(name = "total_linea", precision = 14, scale = 2, nullable = false)
    private BigDecimal totalLinea;

    public FacturaDetalle() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public Factura getFactura() { return factura; }
    public void setFactura(Factura factura) { this.factura = factura; }
    public Integer getProductoId() { return productoId; }
    public void setProductoId(Integer productoId) { this.productoId = productoId; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public BigDecimal getCantidad() { return cantidad; }
    public void setCantidad(BigDecimal cantidad) { this.cantidad = cantidad; }
    public BigDecimal getValorUnitario() { return valorUnitario; }
    public void setValorUnitario(BigDecimal valorUnitario) { this.valorUnitario = valorUnitario; }
    public BigDecimal getDescuento() { return descuento; }
    public void setDescuento(BigDecimal descuento) { this.descuento = descuento; }
    public BigDecimal getPorcentajeIva() { return porcentajeIva; }
    public void setPorcentajeIva(BigDecimal porcentajeIva) { this.porcentajeIva = porcentajeIva; }
    public BigDecimal getPorcentajeImpoconsumo() { return porcentajeImpoconsumo; }
    public void setPorcentajeImpoconsumo(BigDecimal porcentajeImpoconsumo) { this.porcentajeImpoconsumo = porcentajeImpoconsumo; }
    public BigDecimal getTotalLinea() { return totalLinea; }
    public void setTotalLinea(BigDecimal totalLinea) { this.totalLinea = totalLinea; }
}
