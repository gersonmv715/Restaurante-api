package com.example.demo.validator;

public class ProductoValidator {

    public static boolean validateNombre(String nombre) {
        return nombre != null && !nombre.trim().isEmpty();
    }

    public static boolean validatePrecio(double precio) {
        return precio > 0;
    }

    public static boolean validateCategoria(String categoria) {
        return categoria != null
                && (categoria.equalsIgnoreCase("plato")
                || categoria.equalsIgnoreCase("bebida")
                || categoria.equalsIgnoreCase("postre"));
    }
}
