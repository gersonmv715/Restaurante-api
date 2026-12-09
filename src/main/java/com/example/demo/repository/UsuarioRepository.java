
package com.example.demo.repository;

import com.example.demo.entity.Usuario;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {

    Optional<Usuario> findByCorreo(String correo);

    boolean existsByCorreo(String correo);

    List<Usuario> findByNombreContainingIgnoreCase(String nombre);

    List<Usuario> findByRol_NombreIgnoreCase(String nombreRol);

    List<Usuario> findByHabilitado(boolean habilitado);
}

