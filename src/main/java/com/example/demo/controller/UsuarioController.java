
package com.example.demo.controller;

import com.example.demo.Dto.UsuarioResponse;
import com.example.demo.entity.Usuario;
import com.example.demo.service.UsuarioService;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
@PreAuthorize("hasRole('ADMIN')")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    // Listar todos los usuarios
    @GetMapping
    public List<UsuarioResponse> listarUsuarios() {
        return usuarioService.listarUsuarios()
                .stream()
                .map(this::convertirRespuesta)
                .toList();
    }

    // Buscar usuario por ID
    @GetMapping("/{id}")
    public UsuarioResponse buscarPorId(@PathVariable int id) {
        return convertirRespuesta(usuarioService.buscarPorId(id));
    }

    // Buscar usuarios por nombre
    @GetMapping("/buscar")
    public List<UsuarioResponse> buscarPorNombre(
            @RequestParam String nombre) {

        return usuarioService.buscarPorNombre(nombre)
                .stream()
                .map(this::convertirRespuesta)
                .toList();
    }

    // Filtrar usuarios por rol
    @GetMapping("/rol/{rol}")
    public List<UsuarioResponse> buscarPorRol(@PathVariable String rol) {
        return usuarioService.buscarPorRol(rol)
                .stream()
                .map(this::convertirRespuesta)
                .toList();
    }

    // Filtrar usuarios por estado
    @GetMapping("/estado/{habilitado}")
    public List<UsuarioResponse> buscarPorEstado(
            @PathVariable boolean habilitado) {

        return usuarioService.buscarPorEstado(habilitado)
                .stream()
                .map(this::convertirRespuesta)
                .toList();
    }

    // Activar o desactivar usuario
    @PatchMapping("/{id}/estado")
    public UsuarioResponse cambiarEstado(
            @PathVariable int id,
            @RequestParam boolean habilitado) {

        Usuario usuario = usuarioService.cambiarEstado(id, habilitado);
        return convertirRespuesta(usuario);
    }

    // Convertir entidad a DTO seguro
    private UsuarioResponse convertirRespuesta(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getCorreo(),
                usuario.getRol().getNombre(),
                usuario.isHabilitado()
        );
    }
}

