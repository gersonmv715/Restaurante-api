package com.example.demo.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

@Entity
@Table(name = "resoluciones")
public class Resolucion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @NotBlank(message = "El número de resolución es obligatorio")
    @Size(max = 30)
    @Column(name = "numero_resolucion")
    private String numeroResolucion;

    @Size(max = 10)
    private String prefijo;

    @Positive(message = "El rango inicial debe ser mayor a 0")
    @Column(name = "rango_desde")
    private int rangoDesde;

    @Positive(message = "El rango final debe ser mayor a 0")
    @Column(name = "rango_hasta")
    private int rangoHasta;

    @NotNull(message = "La fecha de inicio es obligatoria")
    @Column(name = "fecha_inicio")
    private LocalDate fechaInicio;

    @NotNull(message = "La fecha de fin es obligatoria")
    @Column(name = "fecha_fin")
    private LocalDate fechaFin;

    @Size(max = 100)
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(name = "clave_tecnica")
    private String claveTecnica;

    @Column(name = "activa")
    private Boolean activa;

    public Resolucion() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public String getNumeroResolucion() { return numeroResolucion; }
    public void setNumeroResolucion(String numeroResolucion) { this.numeroResolucion = numeroResolucion; }
    public String getPrefijo() { return prefijo; }
    public void setPrefijo(String prefijo) { this.prefijo = prefijo; }
    public int getRangoDesde() { return rangoDesde; }
    public void setRangoDesde(int rangoDesde) { this.rangoDesde = rangoDesde; }
    public int getRangoHasta() { return rangoHasta; }
    public void setRangoHasta(int rangoHasta) { this.rangoHasta = rangoHasta; }
    public LocalDate getFechaInicio() { return fechaInicio; }
    public void setFechaInicio(LocalDate fechaInicio) { this.fechaInicio = fechaInicio; }
    public LocalDate getFechaFin() { return fechaFin; }
    public void setFechaFin(LocalDate fechaFin) { this.fechaFin = fechaFin; }
    public String getClaveTecnica() { return claveTecnica; }
    public void setClaveTecnica(String claveTecnica) { this.claveTecnica = claveTecnica; }
    public Boolean getActiva() { return activa; }
    public void setActiva(Boolean activa) { this.activa = activa; }
}