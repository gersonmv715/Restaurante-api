package com.example.demo.service;

import com.example.demo.entity.Cliente;
import com.example.demo.exception.RecursoDuplicadoException;
import com.example.demo.exception.RecursoNoEncontradoException;
import com.example.demo.repository.ClienteRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ClienteService {

    private final ClienteRepository clienteRepository;

    public ClienteService(ClienteRepository clienteRepository) {
        this.clienteRepository = clienteRepository;
    }

    public List<Cliente> listar() {
        return clienteRepository.findAll();
    }

    public Cliente buscarPorId(int id) {
        return clienteRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el cliente con id " + id));
    }

    public List<Cliente> buscarPorDocumento(String numeroDocumento) {
        return clienteRepository.findByNumeroDocumento(numeroDocumento.trim());
    }

    public List<Cliente> buscarPorNombre(String nombre) {
        return clienteRepository.findByNombreContainingIgnoreCase(nombre);
    }

    public Cliente crear(Cliente cliente) {
        normalizar(cliente);
        if (clienteRepository.existsByTipoDocumentoAndNumeroDocumento(
                cliente.getTipoDocumento(), cliente.getNumeroDocumento())) {
            throw new RecursoDuplicadoException("Ya existe un cliente con ese tipo y número de documento.");
        }
        cliente.setId(0);
        return clienteRepository.save(cliente);
    }

    public Cliente actualizar(int id, Cliente datos) {
        Cliente cliente = buscarPorId(id);
        normalizar(datos);
        if (clienteRepository.existsByTipoDocumentoAndNumeroDocumentoAndIdNot(
                datos.getTipoDocumento(), datos.getNumeroDocumento(), id)) {
            throw new RecursoDuplicadoException("Ya existe otro cliente con ese tipo y número de documento.");
        }
        cliente.setTipoDocumento(datos.getTipoDocumento());
        cliente.setNumeroDocumento(datos.getNumeroDocumento());
        cliente.setNombre(datos.getNombre());
        cliente.setCorreo(datos.getCorreo());
        cliente.setTelefono(datos.getTelefono());
        cliente.setDireccion(datos.getDireccion());
        cliente.setCiudad(datos.getCiudad());
        return clienteRepository.save(cliente);
    }

    public void eliminar(int id) {
        buscarPorId(id);
        clienteRepository.deleteById(id); // si tiene facturas, el handler responde 409
    }

    private void normalizar(Cliente c) {
        c.setTipoDocumento(c.getTipoDocumento().trim().toUpperCase());
        c.setNumeroDocumento(c.getNumeroDocumento().trim());
        c.setNombre(c.getNombre().trim());
    }
}