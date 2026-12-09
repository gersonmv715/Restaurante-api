
package com.example.demo.service;

import com.example.demo.Dto.VentaDTO;
import com.example.demo.Dto.ComprobanteVentaDTO;
import com.example.demo.Dto.DetalleComprobanteDTO;

import com.example.demo.entity.Cliente;
import com.example.demo.entity.Pedido;
import com.example.demo.entity.PedidoDetalle;
import com.example.demo.entity.Venta;

import com.example.demo.exception.RecursoDuplicadoException;
import com.example.demo.exception.RecursoNoEncontradoException;

import com.example.demo.repository.ClienteRepository;
import com.example.demo.repository.PedidoRepository;
import com.example.demo.repository.VentaRepository;

import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VentaService {

    private final VentaRepository ventaRepository;
    private final PedidoRepository pedidoRepository;
    private final ClienteRepository clienteRepository;

    private static final Set<String> METODOS_PAGO =
            Set.of("EFECTIVO", "TARJETA", "TRANSFERENCIA");

    public VentaService(
            VentaRepository ventaRepository,
            PedidoRepository pedidoRepository,
            ClienteRepository clienteRepository) {

        this.ventaRepository = ventaRepository;
        this.pedidoRepository = pedidoRepository;
        this.clienteRepository = clienteRepository;
    }

    // REGISTRAR VENTA
    @Transactional
    public VentaDTO registrarVenta(
            int pedidoId,
            Integer clienteId,
            String metodoPago) {

        Pedido pedido = pedidoRepository.findById(pedidoId)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Pedido no encontrado."));

        if (!"PENDIENTE".equals(pedido.getEstado())
                && !"LISTO".equals(pedido.getEstado())) {

            throw new IllegalArgumentException(
                    "El pedido no está disponible para cobrar.");
        }

        if (ventaRepository.existsByPedido_Id(pedidoId)) {
            throw new RecursoDuplicadoException(
                    "Este pedido ya tiene una venta registrada.");
        }

        if (metodoPago == null || metodoPago.isBlank()) {
            throw new IllegalArgumentException(
                    "El método de pago es obligatorio.");
        }

        metodoPago = metodoPago.trim().toUpperCase();

        if (!METODOS_PAGO.contains(metodoPago)) {
            throw new IllegalArgumentException(
                    "Método de pago no válido.");
        }

        Cliente cliente = null;
        String tipoCliente = "CONSUMIDOR_FINAL";

        if (clienteId != null) {
            cliente = clienteRepository.findById(clienteId)
                    .orElseThrow(() ->
                            new RecursoNoEncontradoException(
                                    "Cliente no encontrado."));

            tipoCliente = "REGISTRADO";
        }

        Venta venta = new Venta();

        venta.setPedido(pedido);
        venta.setCliente(cliente);
        venta.setTipoCliente(tipoCliente);
        venta.setMetodoPago(metodoPago);
        venta.setTotal(pedido.getTotal());

        pedido.setEstado("PAGADO");
        pedidoRepository.save(pedido);

        Venta ventaGuardada = ventaRepository.save(venta);

        return convertirADTO(ventaGuardada);
    }

    // LISTAR VENTAS
    @Transactional(readOnly = true)
    public List<VentaDTO> listarVentas() {

        return ventaRepository.findAllByOrderByFechaVentaDesc()
                .stream()
                .map(this::convertirADTO)
                .toList();
    }

    // BUSCAR VENTA POR ID
    @Transactional(readOnly = true)
    public VentaDTO buscarPorId(int id) {

        Venta venta = ventaRepository.findById(id)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "Venta no encontrada."));

        return convertirADTO(venta);
    }

    // BUSCAR VENTA POR PEDIDO
    @Transactional(readOnly = true)
    public VentaDTO buscarPorPedido(int pedidoId) {

        Venta venta = ventaRepository.findByPedido_Id(pedidoId)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "No existe una venta para ese pedido."));

        return convertirADTO(venta);
    }

    // OBTENER COMPROBANTE DE UNA VENTA
    @Transactional(readOnly = true)
    public ComprobanteVentaDTO obtenerComprobante(int ventaId) {

        Venta venta = ventaRepository.buscarVentaCompletaPorId(ventaId)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "No existe un comprobante para esta venta."));

        return convertirAComprobante(venta);
    }

    // LISTAR COMPROBANTES PARA EL HISTORIAL
    @Transactional(readOnly = true)
    public List<ComprobanteVentaDTO> listarComprobantes() {

        return ventaRepository.listarVentasCompletas()
                .stream()
                .map(this::convertirAComprobante)
                .toList();
    }

    // CONVERTIR VENTA A DTO
    private VentaDTO convertirADTO(Venta venta) {

        VentaDTO.PedidoResumenDTO pedidoDTO =
                new VentaDTO.PedidoResumenDTO(
                        venta.getPedido().getId()
                );

        VentaDTO.ClienteResumenDTO clienteDTO = null;

        if (venta.getCliente() != null) {
            clienteDTO = new VentaDTO.ClienteResumenDTO(
                    venta.getCliente().getId(),
                    venta.getCliente().getNombre()
            );
        }

        return new VentaDTO(
                venta.getId(),
                pedidoDTO,
                clienteDTO,
                venta.getTipoCliente(),
                venta.getMetodoPago(),
                venta.getTotal(),
                venta.getFechaVenta()
        );
    }

    // CONVERTIR VENTA A COMPROBANTE
    private ComprobanteVentaDTO convertirAComprobante(Venta venta) {

        Cliente cliente = venta.getCliente();

        ComprobanteVentaDTO.ClienteComprobanteDTO clienteDTO = null;

        if (cliente != null) {
            clienteDTO = new ComprobanteVentaDTO.ClienteComprobanteDTO(
                    cliente.getId(),
                    cliente.getNombre()
            );
        }

        List<DetalleComprobanteDTO> detallesDTO =
                venta.getPedido().getDetalles()
                        .stream()
                        .map(this::convertirDetalleComprobante)
                        .toList();

        return new ComprobanteVentaDTO(
                venta.getId(),
                venta.getPedido().getId(),
                venta.getFechaVenta(),
                clienteDTO,
                venta.getTipoCliente(),
                venta.getMetodoPago(),
                venta.getTotal(),
                detallesDTO
        );
    }

    // CONVERTIR DETALLE DEL PEDIDO
    private DetalleComprobanteDTO convertirDetalleComprobante(
            PedidoDetalle detalle) {

        return new DetalleComprobanteDTO(
                detalle.getProducto().getNombre(),
                detalle.getCantidad(),
                detalle.getPrecioUnitario(),
                detalle.getSubtotal()
        );
    }
}
