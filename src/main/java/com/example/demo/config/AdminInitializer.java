
package com.example.demo.config;

import com.example.demo.entity.Rol;
import com.example.demo.entity.Usuario;
import com.example.demo.repository.RolRepository;
import com.example.demo.repository.UsuarioRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminInitializer {

    @Bean
    public CommandLineRunner crearAdministradorInicial(
            UsuarioRepository usuarioRepository,
            RolRepository rolRepository,
            PasswordEncoder passwordEncoder) {

        return args -> {

            String correo = System.getenv("ADMIN_EMAIL");
            String password = System.getenv("ADMIN_PASSWORD");

            if (correo == null || correo.isBlank()
                    || password == null || password.isBlank()) {
                System.out.println(
                        "Creación del administrador omitida: faltan variables de entorno.");
                return;
            }

            correo = correo.trim().toLowerCase();

            if (usuarioRepository.existsByCorreo(correo)) {
                System.out.println("El administrador ya existe.");
                return;
            }

            Rol rolAdmin = rolRepository
                    .findByNombreIgnoreCase("ADMIN")
                    .orElseThrow(() -> new IllegalStateException(
                            "No existe el rol ADMIN en MySQL."));

            Usuario admin = new Usuario();
            admin.setNombre("Administrador");
            admin.setCorreo(correo);
            admin.setPassword(passwordEncoder.encode(password));
            admin.setRol(rolAdmin);
            admin.setHabilitado(true);

            usuarioRepository.save(admin);

            System.out.println(
                    "Administrador inicial creado correctamente.");
        };
    }
}

