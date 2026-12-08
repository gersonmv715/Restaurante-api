
package com.example.demo.service;

import com.example.demo.Dto.FacturaRequest;
import com.example.demo.Dto.FacturaResponse;
import com.example.demo.entity.Cliente;
import com.example.demo.entity.Factura;
import com.example.demo.entity.FacturaDetalle;
import com.example.demo.entity.Producto;
import com.example.demo.entity.Resolucion;
import com.example.demo.exception.DatosInvalidosException;
import com.example.demo.exception.RecursoNoEncontradoException;
import com.example.demo.repository.ClienteRepository;
import com.example.demo.repository.FacturaRepository;
import com.example.demo.repository.MesaRepository;
import com.example.demo.repository.ProductoRepository;
import com.example.demo.repository.ResolucionRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FacturaService {

    private static final BigDecimal CIEN = BigDecimal.valueOf(100);

    private final FacturaRepository facturaRepository;
    private final ResolucionRepository resolucionRepository;
    private final ClienteRepository clienteRepository;
    private final MesaRepository mesaRepository;
    private final ProductoRepository productoRepository;

    public FacturaService(
            FacturaRepository facturaRepository,
            ResolucionRepository resolucionRepository,
            ClienteRepository clienteRepository,
            MesaRepository mesaRepository,
            ProductoRepository productoRepository) {

        this.facturaRepository = facturaRepository;
        this.resolucionRepository = resolucionRepository;
        this.clienteRepository = clienteRepository;
        this.mesaRepository = mesaRepository;
        this.productoRepository = productoRepository;
    }

    // Resolución elegida y número asignado a la factura
    private record Asignacion(Resolucion resolucion, int numero) {}

    // CREAR FACTURA
    @Transactional
    public FacturaResponse crear(FacturaRequest req) {

        Cliente cliente = clienteRepository.findById(req.clienteId())
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe el cliente con id " + req.clienteId()));

        if (req.mesaId() != null &&
                !mesaRepository.existsById(req.mesaId())) {

            throw new RecursoNoEncontradoException(
                    "No existe la mesa con id " + req.mesaId());
        }

        // Asignar resolución y consecutivo
        Asignacion asignacion = asignarConsecutivo();

        Factura factura = new Factura();

        factura.setResolucion(asignacion.resolucion());
        factura.setPrefijo(asignacion.resolucion().getPrefijo());
        factura.setNumero(asignacion.numero());
        factura.setFechaEmision(LocalDateTime.now());
        factura.setCliente(cliente);
        factura.setMesaId(req.mesaId());
        factura.setFormaPago(req.formaPago());
        factura.setMedioPago(req.medioPago());
        factura.setEstadoDian("PENDIENTE");

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal totalDescuento = BigDecimal.ZERO;
        BigDecimal totalIva = BigDecimal.ZERO;
        BigDecimal totalImpo = BigDecimal.ZERO;

        // Procesar detalles de la factura
        for (FacturaRequest.DetalleRequest d : req.detalles()) {

            Producto producto = productoRepository.findById(d.productoId())
                    .orElseThrow(() -> new RecursoNoEncontradoException(
                            "No existe el producto con id " + d.productoId()));

            if (!producto.isDisponible()) {
                throw new DatosInvalidosException(
                        "El producto " + producto.getNombre() +
                                " no está disponible.");
            }

            BigDecimal cantidad = dos(d.cantidad());
            BigDecimal descuento = dos(nvl(d.descuento()));
            BigDecimal porcIva = dos(nvl(d.porcentajeIva()));
            BigDecimal porcImpo = dos(nvl(d.porcentajeImpoconsumo()));

            BigDecimal bruto = dos(cantidad.multiply(producto.getPrecio()));

            if (descuento.compareTo(bruto) > 0) {
                throw new DatosInvalidosException(
                        "El descuento de " + producto.getNombre() +
                                " no puede superar el valor de la línea.");
            }

            BigDecimal base = bruto.subtract(descuento);

            BigDecimal iva = base.multiply(porcIva)
                    .divide(CIEN, 2, RoundingMode.HALF_UP);

            BigDecimal impo = base.multiply(porcImpo)
                    .divide(CIEN, 2, RoundingMode.HALF_UP);

            FacturaDetalle detalle = new FacturaDetalle();

            detalle.setFactura(factura);
            detalle.setProductoId(producto.getId());
            detalle.setDescripcion(producto.getNombre());
            detalle.setCantidad(cantidad);
            detalle.setValorUnitario(producto.getPrecio());
            detalle.setDescuento(descuento);
            detalle.setPorcentajeIva(porcIva);
            detalle.setPorcentajeImpoconsumo(porcImpo);
            detalle.setTotalLinea(base.add(iva).add(impo));

            factura.getDetalles().add(detalle);

            subtotal = subtotal.add(bruto);
            totalDescuento = totalDescuento.add(descuento);
            totalIva = totalIva.add(iva);
            totalImpo = totalImpo.add(impo);
        }

        BigDecimal propina = dos(nvl(req.propina()));

        factura.setSubtotal(subtotal);
        factura.setTotalDescuento(totalDescuento);
        factura.setTotalIva(totalIva);
        factura.setTotalImpoconsumo(totalImpo);
        factura.setPropina(propina);

        factura.setTotal(
                subtotal.subtract(totalDescuento)
                        .add(totalIva)
                        .add(totalImpo)
                        .add(propina)
        );

        return aResponse(facturaRepository.save(factura));
    }

    // LISTAR FACTURAS
    @Transactional(readOnly = true)
    public List<FacturaResponse> listar(Integer clienteId) {

        List<Factura> facturas = (clienteId != null)
                ? facturaRepository.findByCliente_Id(clienteId)
                : facturaRepository.findAll();

        return facturas.stream()
                .map(this::aResponse)
                .toList();
    }

    // BUSCAR FACTURA POR ID
    @Transactional(readOnly = true)
    public FacturaResponse buscarPorId(int id) {

        return facturaRepository.findById(id)
                .map(this::aResponse)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "No existe la factura con id " + id));
    }

    // ASIGNAR RESOLUCIÓN Y CONSECUTIVO
    private Asignacion asignarConsecutivo() {

        LocalDate hoy = LocalDate.now();

        // Diagnóstico temporal
        System.out.println("========== DIAGNOSTICO FACTURAS ==========");
        System.out.println("FECHA JAVA: " + hoy);

        System.out.println("TOTAL RESOLUCIONES EN BD: "
                + resolucionRepository.count());

        List<Resolucion> todas = resolucionRepository.findAll();

        for (Resolucion r : todas) {
            System.out.println(
                    "ID: " + r.getId()
                            + " | ACTIVA: " + r.getActiva()
                            + " | INICIO: " + r.getFechaInicio()
                            + " | FIN: " + r.getFechaFin()
            );
        }

        List<Resolucion> vigentes = resolucionRepository
                .findByActivaTrueAndFechaInicioLessThanEqualAndFechaFinGreaterThanEqual(
                        hoy, hoy);

        System.out.println("RESOLUCIONES VIGENTES EN FACTURAS: "
                + vigentes.size());

        System.out.println("==========================================");

        if (vigentes.isEmpty()) {
            throw new DatosInvalidosException(
                    "No hay una resolución de facturación vigente.");
        }

        // Bloquear resolución y asignar consecutivo
        for (Resolucion v : vigentes) {

            Resolucion r = resolucionRepository.findByIdForUpdate(v.getId())
                    .orElseThrow(() -> new RecursoNoEncontradoException(
                            "La resolución ya no existe."));

            Integer max = facturaRepository.maxNumero(r.getId());

            int siguiente = (max == null)
                    ? r.getRangoDesde()
                    : Math.max(max + 1, r.getRangoDesde());

            if (siguiente <= r.getRangoHasta()) {
                return new Asignacion(r, siguiente);
            }
        }

        throw new DatosInvalidosException(
                "La resolución vigente agotó su rango de numeración.");
    }

    // CONVERTIR FACTURA A RESPUESTA
    private FacturaResponse aResponse(Factura f) {

        List<FacturaResponse.DetalleResponse> detalles =
                f.getDetalles().stream()
                        .map(d -> new FacturaResponse.DetalleResponse(
                                d.getId(),
                                d.getProductoId(),
                                d.getDescripcion(),
                                d.getCantidad(),
                                d.getValorUnitario(),
                                d.getDescuento(),
                                d.getPorcentajeIva(),
                                d.getPorcentajeImpoconsumo(),
                                d.getTotalLinea()))
                        .toList();

        return new FacturaResponse(
                f.getId(),
                f.getResolucion().getId(),
                f.getPrefijo(),
                f.getNumero(),
                f.getFechaEmision(),
                f.getCliente().getId(),
                f.getCliente().getNombre(),
                f.getMesaId(),
                f.getFormaPago(),
                f.getMedioPago(),
                f.getSubtotal(),
                f.getTotalDescuento(),
                f.getTotalIva(),
                f.getTotalImpoconsumo(),
                f.getPropina(),
                f.getTotal(),
                f.getCufe(),
                f.getEstadoDian(),
                detalles);
    }

    // EVITAR VALORES NULOS
    private BigDecimal nvl(BigDecimal valor) {
        return valor == null ? BigDecimal.ZERO : valor;
    }

    // REDONDEAR A DOS DECIMALES
    private BigDecimal dos(BigDecimal valor) {
        return valor.setScale(2, RoundingMode.HALF_UP);
    }
}
