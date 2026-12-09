
package com.example.demo.security;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageHeaders;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Component;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    public WebSocketAuthInterceptor(
            JwtService jwtService,
            UserDetailsService userDetailsService) {

        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel) {

        StompHeaderAccessor accessor =
                StompHeaderAccessor.getAccessor(
                        message,
                        StompHeaderAccessor.class
                );

        if (accessor == null) {
            throw new AccessDeniedException(
                    "No se pudo validar el mensaje WebSocket."
            );
        }

        StompCommand command = accessor.getCommand();

        // AUTENTICAR CON JWT AL CONECTARSE
        if (StompCommand.CONNECT.equals(command)) {

            String authorization =
                    accessor.getFirstNativeHeader("Authorization");

            if (authorization == null ||
                    !authorization.startsWith("Bearer ")) {

                throw new AccessDeniedException(
                        "Se requiere un token JWT para conectar."
                );
            }

            try {

                String token = authorization.substring(7);

                String correo = jwtService.extraerCorreo(token);

                UserDetails userDetails =
                        userDetailsService.loadUserByUsername(correo);

                if (!jwtService.esTokenValido(token, userDetails)) {
                    throw new AccessDeniedException(
                            "El token JWT no es válido."
                    );
                }

                Authentication authentication =
                        new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                userDetails.getAuthorities()
                        );

                accessor.setUser(authentication);

                System.out.println(
                        "WebSocket autenticado: " + correo
                );

            } catch (AccessDeniedException ex) {
                throw ex;

            } catch (Exception ex) {

                throw new AccessDeniedException(
                        "No fue posible autenticar la conexión WebSocket."
                );
            }
        }

        // VALIDAR SUSCRIPCIÓN A PEDIDOS
        if (StompCommand.SUBSCRIBE.equals(command)) {

            Authentication authentication =
                    (Authentication) accessor.getUser();

            if (authentication == null ||
                    !authentication.isAuthenticated()) {

                throw new AccessDeniedException(
                        "No existe una sesión autenticada."
                );
            }

            String destino = accessor.getDestination();

            boolean tienePermiso = authentication.getAuthorities()
                    .stream()
                    .anyMatch(authority ->
                            authority.getAuthority().equals("ROLE_ADMIN") ||
                                    authority.getAuthority().equals("ROLE_COCINA")
                    );

            if (!"/topic/pedidos".equals(destino) || !tienePermiso) {

                throw new AccessDeniedException(
                        "No tienes permiso para acceder a este canal."
                );
            }

            System.out.println(
                    "Suscripción WebSocket autorizada: " + destino
            );
        }

        return MessageBuilder.createMessage(
                message.getPayload(),
                accessor.getMessageHeaders()
        );
    }
}
