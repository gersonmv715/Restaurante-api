
package com.example.demo.service;

import com.example.demo.entity.*;
import com.example.demo.repository.*;
import com.example.demo.exception.RecursoNoEncontradoException;
import com.example.demo.Dto.PedidoDTO;
import com.example.demo.Dto.PedidoDetalleDTO;

import jakarta.transaction.Transactional;

import org.springframework.stereotype.Service;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

@Service
public class PedidoService {

    private final PedidoRepository pedidoRepository;
    private final PedidoDetalleRepository detalleRepository;
    private final MesaRepository mesaRepository;
    private final ProductoRepository productoRepository;
    private final UsuarioRepository usuarioRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private static final Set<String> ESTADOS_CERRADOS =
            Set.of("PAGADO", "CANCELADO");

    public PedidoService(
            PedidoRepository pedidoRepository,
            PedidoDetalleRepository detalleRepository,
            MesaRepository mesaRepository,
            ProductoRepository productoRepository,
            UsuarioRepository usuarioRepository,
            SimpMessagingTemplate messagingTemplate) {

        this.pedidoRepository = pedidoRepository;
        this.detalleRepository = detalleRepository;
        this.mesaRepository = mesaRepository;
        this.productoRepository = productoRepository;
        this.usuarioRepository = usuarioRepository;
        this.messagingTemplate = messagingTemplate;
    }

    // CREAR PEDIDO
    @Transactional
    public Pedido crearPedido(
            int mesaId,
            String correoMesero,
            List<DetalleSolicitud> productos) {

        Mesa mesa = mesaRepository.findById(mesaId)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException("Mesa no encontrada"));

        Usuario mesero = usuarioRepository.findByCorreo(correoMesero)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException("Usuario no encontrado"));

        if (productos == null || productos.isEmpty()) {
            throw new IllegalArgumentException(
                    "El pedido debe contener productos.");
        }

        if (!mesero.isHabilitado()) {
            throw new IllegalArgumentException(
                    "El usuario está deshabilitado.");
        }

        String rol = mesero.getRol().getNombre();

        if (!rol.equalsIgnoreCase("mesero")
                && !rol.equalsIgnoreCase("admin")) {
            throw new IllegalArgumentException(
                    "El usuario no tiene permiso para registrar pedidos.");
        }

        Pedido pedido = new Pedido();
        pedido.setMesa(mesa);
        pedido.setMesero(mesero);
        pedido.setEstado("PENDIENTE");
        pedido.setTotal(BigDecimal.ZERO);

        pedido = pedidoRepository.save(pedido);

        BigDecimal total = BigDecimal.ZERO;

        for (DetalleSolicitud solicitud : productos) {

            if (solicitud.cantidad() <= 0) {
                throw new IllegalArgumentException(
                        "La cantidad debe ser mayor a cero.");
            }

            Producto producto = productoRepository.findById(
                    solicitud.productoId()
            ).orElseThrow(() ->
                    new RecursoNoEncontradoException(
                            "Producto no encontrado"));

            if (!producto.isDisponible()) {
                throw new IllegalArgumentException(
                        "El producto " + producto.getNombre()
                                + " no está disponible.");
            }

            BigDecimal precio = producto.getPrecio();

            BigDecimal subtotal = precio.multiply(
                    BigDecimal.valueOf(solicitud.cantidad())
            );

            PedidoDetalle detalle = new PedidoDetalle();
            detalle.setPedido(pedido);
            detalle.setProducto(producto);
            detalle.setCantidad(solicitud.cantidad());
            detalle.setPrecioUnitario(precio);
            detalle.setSubtotal(subtotal);

            detalleRepository.save(detalle);

            total = total.add(subtotal);
        }

        pedido.setTotal(total);
        pedido = pedidoRepository.save(pedido);

        mesa.setEstado("OCUPADA");
        mesaRepository.save(mesa);

        // PREPARAR NOTIFICACIÓN PARA COCINA
        PedidoDTO notificacion = convertirADTO(pedido);

        // ENVIAR NOTIFICACIÓN DESPUÉS DE CONFIRMAR LA TRANSACCIÓN
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        messagingTemplate.convertAndSend(
                                "/topic/pedidos",
                                notificacion
                        );
                    }
                }
        );

        return pedido;
    }

    // LISTAR PEDIDOS CON SUS DETALLES
    @Transactional
    public List<PedidoDTO> listarPedidos() {

        return pedidoRepository.findAll()
                .stream()
                .map(this::convertirADTO)
                .toList();
    }

    // BUSCAR PEDIDO POR ID CON SUS DETALLES
    @Transactional
    public PedidoDTO buscarPorId(int id) {

        Pedido pedido = pedidoRepository.findById(id)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Pedido no encontrado"));

        return convertirADTO(pedido);
    }

    // CONVERTIR PEDIDO A DTO
    private PedidoDTO convertirADTO(Pedido pedido) {

        Mesa mesa = pedido.getMesa();
        Usuario mesero = pedido.getMesero();

        List<PedidoDetalleDTO> detalles =
                detalleRepository.findAll()
                        .stream()
                        .filter(d -> d.getPedido().getId() == pedido.getId())
                        .map(d -> new PedidoDetalleDTO(
                                d.getProducto().getId(),
                                d.getProducto().getNombre(),
                                d.getCantidad(),
                                d.getPrecioUnitario(),
                                d.getSubtotal()
                        ))
                        .toList();

        return new PedidoDTO(
                pedido.getId(),
                mesa.getId(),
                mesa.getCodigo(),
                mesa.getZona(),
                mesero.getNombre(),
                pedido.getEstado(),
                pedido.getTotal(),
                pedido.getFechaCreacion(),
                detalles
        );
    }

    // CAMBIAR ESTADO DEL PEDIDO
    @Transactional
    public Pedido cambiarEstado(int id, String nuevoEstado) {

        Pedido pedido = pedidoRepository.findById(id)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Pedido no encontrado"));

        if (nuevoEstado == null || nuevoEstado.isBlank()) {
            throw new IllegalArgumentException(
                    "El estado es obligatorio.");
        }

        nuevoEstado = nuevoEstado.trim().toUpperCase();

        Set<String> estadosPermitidos = Set.of(
                "PENDIENTE",
                "EN_PREPARACION",
                "LISTO",
                "PAGADO",
                "CANCELADO"
        );

        if (!estadosPermitidos.contains(nuevoEstado)) {
            throw new IllegalArgumentException(
                    "Estado de pedido no válido.");
        }

        if (ESTADOS_CERRADOS.contains(pedido.getEstado())) {
            throw new IllegalArgumentException(
                    "El pedido ya está cerrado.");
        }

        pedido.setEstado(nuevoEstado);
        pedido = pedidoRepository.save(pedido);

        // COMPROBAR SI QUEDAN PEDIDOS ACTIVOS EN LA MESA
        if (ESTADOS_CERRADOS.contains(nuevoEstado)) {

            int mesaId = pedido.getMesa().getId();

            long activos =
                    pedidoRepository.countByMesa_IdAndEstadoNotIn(
                            mesaId,
                            ESTADOS_CERRADOS
                    );

            if (activos == 0) {

                Mesa mesa = mesaRepository.findById(mesaId)
                        .orElseThrow(() ->
                                new RecursoNoEncontradoException(
                                        "Mesa no encontrada"));

                mesa.setEstado("DISPONIBLE");
                mesaRepository.save(mesa);
            }
        }

        return pedido;
    }

    // DATOS RECIBIDOS PARA CREAR PEDIDOS
    public record DetalleSolicitud(
            int productoId,
            int cantidad
    ) {}
}

