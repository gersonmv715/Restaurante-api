
package com.example.demo.service;

import com.example.demo.entity.Mesa;
import com.example.demo.exception.DatosInvalidosException;
import com.example.demo.exception.RecursoDuplicadoException;
import com.example.demo.exception.RecursoNoEncontradoException;
import com.example.demo.repository.MesaRepository;
import com.example.demo.repository.PedidoRepository;

import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class MesaService {

    private final MesaRepository mesaRepository;
    private final PedidoRepository pedidoRepository;

    public MesaService(
            MesaRepository mesaRepository,
            PedidoRepository pedidoRepository) {

        this.mesaRepository = mesaRepository;
        this.pedidoRepository = pedidoRepository;
    }

    public List<Mesa> listar(String zona, String estado) {
        if (zona != null && !zona.isBlank()) {
            return mesaRepository.findByZonaIgnoreCase(zona);
        }

        if (estado != null && !estado.isBlank()) {
            return mesaRepository.findByEstadoIgnoreCase(estado);
        }

        return mesaRepository.findAll();
    }

    public Mesa buscarPorId(int id) {
        return mesaRepository.findById(id)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "No existe la mesa con id " + id
                        ));
    }

    public Mesa crear(Mesa mesa) {
        String codigo = mesa.getCodigo().trim();

        if (mesaRepository.existsByCodigoIgnoreCase(codigo)) {
            throw new RecursoDuplicadoException(
                    "Ya existe una mesa con el código " + codigo
            );
        }

        mesa.setId(0);
        mesa.setCodigo(codigo);

        return mesaRepository.save(mesa);
    }

    public Mesa actualizar(int id, Mesa datos) {
        Mesa mesa = buscarPorId(id);

        String codigo = datos.getCodigo().trim();

        if (mesaRepository.existsByCodigoIgnoreCaseAndIdNot(codigo, id)) {
            throw new RecursoDuplicadoException(
                    "Ya existe otra mesa con el código " + codigo
            );
        }

        mesa.setCodigo(codigo);
        mesa.setZona(datos.getZona());
        mesa.setEstado(datos.getEstado());

        return mesaRepository.save(mesa);
    }

    public Mesa cambiarEstado(int id, String estado) {

        if (estado == null || estado.isBlank()) {
            throw new DatosInvalidosException(
                    "El estado es obligatorio."
            );
        }

        Mesa mesa = buscarPorId(id);

        String nuevoEstado = estado.trim().toUpperCase();

        // No permitir liberar mesas con pedidos activos
        if (nuevoEstado.equals("DISPONIBLE")) {

            long pedidosActivos =
                    pedidoRepository.countByMesa_IdAndEstadoNotIn(
                            id,
                            List.of("PAGADO", "CANCELADO")
                    );

            if (pedidosActivos > 0) {
                throw new DatosInvalidosException(
                        "No se puede liberar esta mesa porque tiene pedidos activos."
                );
            }
        }

        mesa.setEstado(nuevoEstado);

        return mesaRepository.save(mesa);
    }

    public void eliminar(int id) {
        buscarPorId(id);
        mesaRepository.deleteById(id);
    }
}

