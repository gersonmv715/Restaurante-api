
package com.example.demo.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Locale;

import com.example.demo.exception.InvalidProductoDataException;
import com.example.demo.entity.Producto;
import com.example.demo.repository.ProductoRepository;

import org.springframework.stereotype.Service;

@Service
public class ProductoService {

    private final ProductoRepository productoRepository;

    public ProductoService(ProductoRepository productoRepository) {
        this.productoRepository = productoRepository;
    }

    // Crear producto
    public Producto crearProducto(Producto producto)
            throws InvalidProductoDataException {

        if (producto.getNombre() == null ||
                producto.getNombre().trim().isEmpty()) {
            throw new InvalidProductoDataException(
                    "El nombre es obligatorio.");
        }

        if (producto.getPrecio() == null ||
                producto.getPrecio().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidProductoDataException(
                    "El precio debe ser mayor a 0.");
        }

        if (producto.getCategoria() == null) {
            throw new InvalidProductoDataException(
                    "La categoría es obligatoria.");
        }

        String categoria = producto.getCategoria()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (!List.of("plato", "bebida", "postre", "acompañantes")
                .contains(categoria)) {
            throw new InvalidProductoDataException(
                    "La categoría debe ser plato, bebida, postre o acompañantes.");
        }

        producto.setNombre(producto.getNombre().trim());
        producto.setCategoria(categoria);

        if (producto.getDescripcion() != null) {
            producto.setDescripcion(producto.getDescripcion().trim());
        }

        producto.setId(0);

        return productoRepository.save(producto);
    }

    // Buscar por ID
    public Producto findById(int id) {
        return productoRepository.findById(id).orElse(null);
    }

    // Listar todos
    public List<Producto> findAll() {
        return productoRepository.findAll();
    }

    // Buscar por nombre
    public List<Producto> findByNombre(String nombre) {
        return productoRepository
                .findByNombreContainingIgnoreCase(nombre);
    }

    // Buscar por categoría
    public List<Producto> findByCategoria(String categoria) {
        return productoRepository
                .findByCategoriaIgnoreCase(categoria);
    }

    // Buscar por disponibilidad
    public List<Producto> findByDisponible(boolean disponible) {
        return productoRepository.findByDisponible(disponible);
    }

    // Actualizar producto
    public Producto update(Producto producto) {
        if (productoRepository.existsById(producto.getId())) {
            return productoRepository.save(producto);
        }
        return null;
    }

    // Actualización parcial
    public Producto patch(int id, Map<String, Object> updates) {

        Producto producto = productoRepository
                .findById(id).orElse(null);

        if (producto == null) {
            return null;
        }

        updates.forEach((key, value) -> {

            switch (key) {
                case "nombre":
                    producto.setNombre((String) value);
                    break;

                case "descripcion":
                    producto.setDescripcion((String) value);
                    break;

                case "precio":
                    producto.setPrecio(
                            new BigDecimal(value.toString()));
                    break;

                case "categoria":
                    producto.setCategoria((String) value);
                    break;

                case "disponible":
                    producto.setDisponible((Boolean) value);
                    break;

                default:
                    throw new IllegalArgumentException(
                            "Campo no permitido: " + key);
            }
        });

        return productoRepository.save(producto);
    }

    // Eliminar producto
    public void deleteById(int id) {
        productoRepository.deleteById(id);
    }
}

