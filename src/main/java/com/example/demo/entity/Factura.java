package com.example.demo.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "facturas")
public class Factura {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "resolucion_id", nullable = false)
    private Resolucion resolucion;

    @Column(length = 10)
    private String prefijo;

    @Column(nullable = false)
    private int numero;

    @Column(name = "fecha_emision", nullable = false)
    private LocalDateTime fechaEmision;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    @Column(name = "mesa_id")
    private Integer mesaId;

    @Column(name = "forma_pago", length = 30)
    private String formaPago;

    @Column(name = "medio_pago", length = 30)
    private String medioPago;

    @Column(precision = 14, scale = 2, nullable = false)
    private BigDecimal subtotal;

    @Column(name = "total_descuento", precision = 14, scale = 2)
    private BigDecimal totalDescuento;

    @Column(name = "total_iva", precision = 14, scale = 2)
    private BigDecimal totalIva;

    @Column(name = "total_impoconsumo", precision = 14, scale = 2)
    private BigDecimal totalImpoconsumo;

    @Column(precision = 14, scale = 2)
    private BigDecimal propina;

    @Column(precision = 14, scale = 2, nullable = false)
    private BigDecimal total;

    @Column(length = 100)
    private String cufe;

    @Column(name = "estado_dian", length = 30)
    private String estadoDian;

    @OneToMany(mappedBy = "factura", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<FacturaDetalle> detalles = new ArrayList<>();

    public Factura() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public Resolucion getResolucion() { return resolucion; }
    public void setResolucion(Resolucion resolucion) { this.resolucion = resolucion; }
    public String getPrefijo() { return prefijo; }
    public void setPrefijo(String prefijo) { this.prefijo = prefijo; }
    public int getNumero() { return numero; }
    public void setNumero(int numero) { this.numero = numero; }
    public LocalDateTime getFechaEmision() { return fechaEmision; }
    public void setFechaEmision(LocalDateTime fechaEmision) { this.fechaEmision = fechaEmision; }
    public Cliente getCliente() { return cliente; }
    public void setCliente(Cliente cliente) { this.cliente = cliente; }
    public Integer getMesaId() { return mesaId; }
    public void setMesaId(Integer mesaId) { this.mesaId = mesaId; }
    public String getFormaPago() { return formaPago; }
    public void setFormaPago(String formaPago) { this.formaPago = formaPago; }
    public String getMedioPago() { return medioPago; }
    public void setMedioPago(String medioPago) { this.medioPago = medioPago; }
    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal; }
    public BigDecimal getTotalDescuento() { return totalDescuento; }
    public void setTotalDescuento(BigDecimal totalDescuento) { this.totalDescuento = totalDescuento; }
    public BigDecimal getTotalIva() { return totalIva; }
    public void setTotalIva(BigDecimal totalIva) { this.totalIva = totalIva; }
    public BigDecimal getTotalImpoconsumo() { return totalImpoconsumo; }
    public void setTotalImpoconsumo(BigDecimal totalImpoconsumo) { this.totalImpoconsumo = totalImpoconsumo; }
    public BigDecimal getPropina() { return propina; }
    public void setPropina(BigDecimal propina) { this.propina = propina; }
    public BigDecimal getTotal() { return total; }
    public void setTotal(BigDecimal total) { this.total = total; }
    public String getCufe() { return cufe; }
    public void setCufe(String cufe) { this.cufe = cufe; }
    public String getEstadoDian() { return estadoDian; }
    public void setEstadoDian(String estadoDian) { this.estadoDian = estadoDian; }
    public List<FacturaDetalle> getDetalles() { return detalles; }
    public void setDetalles(List<FacturaDetalle> detalles) { this.detalles = detalles; }
}
