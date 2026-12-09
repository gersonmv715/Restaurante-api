
package com.example.demo.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    public JwtAuthFilter(
            JwtService jwtService,
            UserDetailsService userDetailsService) {

        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        System.out.println("\n========== JWT FILTER ==========");
        System.out.println("RUTA: " + request.getRequestURI());
        System.out.println("METODO: " + request.getMethod());

        String authHeader = request.getHeader("Authorization");

        System.out.println("HEADER PRESENTE: " + (authHeader != null));

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            System.out.println("RESULTADO: No se recibió token Bearer.");
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {
            String correo = jwtService.extraerCorreo(token);

            System.out.println("JWT CORREO: " + correo);

            if (SecurityContextHolder.getContext().getAuthentication() == null) {

                UserDetails userDetails =
                        userDetailsService.loadUserByUsername(correo);

                boolean valido = jwtService.esTokenValido(token, userDetails);

                System.out.println("JWT VALIDO: " + valido);
                System.out.println("JWT ROLES: " + userDetails.getAuthorities());

                if (valido) {

                    UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities()
                            );

                    authToken.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request)
                    );

                    SecurityContextHolder.getContext()
                            .setAuthentication(authToken);

                    System.out.println("RESULTADO: Usuario autenticado correctamente.");

                } else {
                    System.out.println("RESULTADO: Token no válido.");
                }

            } else {
                System.out.println("Ya existe una autenticación en el contexto.");
            }

        } catch (Exception ex) {

            System.out.println("ERROR JWT: " + ex.getClass().getSimpleName());
            System.out.println("DETALLE: " + ex.getMessage());

        }

        System.out.println("AUTENTICADO: " +
                SecurityContextHolder.getContext().getAuthentication());

        System.out.println("========== FIN JWT FILTER ==========\n");

        filterChain.doFilter(request, response);
    }
}
