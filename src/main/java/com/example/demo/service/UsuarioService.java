
package com.example.demo.service;

import com.example.demo.entity.Usuario;
import com.example.demo.exception.RecursoNoEncontradoException;
import com.example.demo.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;

    public UsuarioService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    // Consultar todos los usuarios
    @Transactional(readOnly = true)
    public List<Usuario> listarUsuarios() {
        return usuarioRepository.findAll();
    }

    // Buscar usuario por ID
    @Transactional(readOnly = true)
    public Usuario buscarPorId(int id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe un usuario con ID: " + id));
    }

    // Buscar usuarios por nombre
    @Transactional(readOnly = true)
    public List<Usuario> buscarPorNombre(String nombre) {
        return usuarioRepository.findByNombreContainingIgnoreCase(nombre);
    }

    // Filtrar usuarios por rol
    @Transactional(readOnly = true)
    public List<Usuario> buscarPorRol(String rol) {
        return usuarioRepository.findByRol_NombreIgnoreCase(rol);
    }

    // Filtrar usuarios activos o inactivos
    @Transactional(readOnly = true)
    public List<Usuario> buscarPorEstado(boolean habilitado) {
        return usuarioRepository.findByHabilitado(habilitado);
    }

    // Activar o desactivar usuario
    public Usuario cambiarEstado(int id, boolean habilitado) {
        Usuario usuario = buscarPorId(id);
        usuario.setHabilitado(habilitado);
        return usuarioRepository.save(usuario);
    }
}
