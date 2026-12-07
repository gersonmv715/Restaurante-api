package com.example.demo.service;

import java.util.List;

import com.example.demo.entity.Rol;
import com.example.demo.repository.RolRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class RolService {

    private final RolRepository rolRepository;

    @Autowired
    public RolService(RolRepository rolRepository) {
        this.rolRepository = rolRepository;
    }

    public List<Rol> findAll() {
        return rolRepository.findAll();
    }

    public Rol findById(int id) {
        return rolRepository.findById(id).orElse(null);
    }

    public Rol findByNombre(String nombre) {
        return rolRepository.findByNombreIgnoreCase(nombre).orElse(null);
    }

    // Crear un rol: nombre obligatorio y sin repetir
    public Rol crear(Rol rol) {
        if (rol.getNombre() == null || rol.getNombre().isBlank()) {
            throw new IllegalArgumentException("El nombre del rol es obligatorio.");
        }
        if (rolRepository.existsByNombreIgnoreCase(rol.getNombre().trim())) {
            throw new IllegalStateException("Ya existe un rol con ese nombre.");
        }
        rol.setId(0); // fuerza INSERT: el id lo genera MySQL
        rol.setNombre(rol.getNombre().trim().toLowerCase());
        return rolRepository.save(rol);
    }

    // Actualizar el nombre de un rol existente
    public Rol update(int id, Rol datos) {
        Rol existente = rolRepository.findById(id).orElse(null);
        if (existente == null) {
            return null;
        }
        if (datos.getNombre() == null || datos.getNombre().isBlank()) {
            throw new IllegalArgumentException("El nombre del rol es obligatorio.");
        }
        existente.setNombre(datos.getNombre().trim().toLowerCase());
        return rolRepository.save(existente);
    }

    public void deleteById(int id) {
        rolRepository.deleteById(id);
    }
}