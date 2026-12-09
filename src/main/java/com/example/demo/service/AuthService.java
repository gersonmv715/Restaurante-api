
package com.example.demo.service;

import com.example.demo.Dto.AuthResponse;
import com.example.demo.Dto.LoginRequest;
import com.example.demo.Dto.RegisterRequest;
import com.example.demo.entity.Rol;
import com.example.demo.entity.Usuario;
import com.example.demo.exception.DatosInvalidosException;
import com.example.demo.exception.RecursoDuplicadoException;
import com.example.demo.exception.RecursoNoEncontradoException;
import com.example.demo.repository.RolRepository;
import com.example.demo.repository.UsuarioRepository;
import com.example.demo.security.JwtService;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;
import java.util.Set;

@Service
public class AuthService {

    private static final String ROL_POR_DEFECTO = "mesero";;

    private static final Set<String> ROLES_PERMITIDOS =
            Set.of("ADMIN", "COCINA", "MESERO");

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;
    private final JwtService jwtService;

    public AuthService(
            UsuarioRepository usuarioRepository,
            RolRepository rolRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            UserDetailsService userDetailsService,
            JwtService jwtService) {

        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.jwtService = jwtService;
    }

    public AuthResponse registrar(RegisterRequest req) {

        String correo = req.correo().trim().toLowerCase(Locale.ROOT);

        if (usuarioRepository.existsByCorreo(correo)) {
            throw new RecursoDuplicadoException(
                    "Ya existe un usuario registrado con ese correo.");
        }

        String nombreRol = (req.rol() == null || req.rol().isBlank())
                ? ROL_POR_DEFECTO
                : req.rol().trim().toUpperCase(Locale.ROOT);

        if (!ROLES_PERMITIDOS.contains(nombreRol)) {
            throw new DatosInvalidosException(
                    "El rol debe ser ADMIN, COCINA o MESERO.");
        }



        Rol rol = rolRepository.findByNombreIgnoreCase(nombreRol)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "El rol " + nombreRol + " no existe en la base de datos."));

        Usuario usuario = new Usuario();
        usuario.setNombre(req.nombre().trim());
        usuario.setCorreo(correo);
        usuario.setPassword(passwordEncoder.encode(req.password()));
        usuario.setRol(rol);
        usuario.setHabilitado(true);

        usuarioRepository.save(usuario);

        UserDetails userDetails =
                userDetailsService.loadUserByUsername(correo);

        String token = jwtService.generarToken(userDetails);

        return new AuthResponse(
                token,
                "Bearer",
                usuario.getNombre(),
                usuario.getCorreo(),
                rol.getNombre());
    }

    public AuthResponse login(LoginRequest req) {

        String correo = req.correo().trim().toLowerCase(Locale.ROOT);

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            correo,
                            req.password()));

        } catch (AuthenticationException ex) {
            throw new BadCredentialsException(
                    "Correo o contraseña incorrectos.");
        }

        Usuario usuario = usuarioRepository.findByCorreo(correo)
                .orElseThrow(() -> new BadCredentialsException(
                        "Correo o contraseña incorrectos."));

        String nombreRol = usuario.getRol().getNombre()
                .trim().toUpperCase(Locale.ROOT);

        if (!ROLES_PERMITIDOS.contains(nombreRol)) {
            throw new BadCredentialsException(
                    "El usuario tiene un rol no autorizado.");
        }

        UserDetails userDetails =
                userDetailsService.loadUserByUsername(correo);

        String token = jwtService.generarToken(userDetails);

        return new AuthResponse(
                token,
                "Bearer",
                usuario.getNombre(),
                usuario.getCorreo(),
                nombreRol);
    }
}
