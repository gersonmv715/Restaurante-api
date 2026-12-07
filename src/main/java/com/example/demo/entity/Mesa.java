package com.example.demo.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "mesas")
public class Mesa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int id;

    @NotBlank(message = "El código es obligatorio")
    @Size(max = 20)
    private String codigo;

    @NotBlank(message = "La zona es obligatoria")
    @Size(max = 20)
    private String zona;

    @NotBlank(message = "El estado es obligatorio")
    @Size(max = 20)
    private String estado;

    public Mesa() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public String getCodigo() { return codigo; }
    public void setCodigo(String codigo) { this.codigo = codigo; }
    public String getZona() { return zona; }
    public void setZona(String zona) { this.zona = zona; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
}