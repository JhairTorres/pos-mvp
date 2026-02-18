package com.pos.services;

import com.pos.models.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * SaleService - Lógica de negocio para ventas
 * 
 * Esta clase implementa los cálculos financieros y validaciones
 * para el procesamiento de ventas en el POS MVP.
 * 
 * INTEGRACIÓN CON NODE.JS:
 * La lógica de este servicio Java se ejecuta como microservicio HTTP
 * y es invocada desde el backend Node.js mediante llamadas REST.
 * 
 * Ejemplo de invocación desde Node.js:
 *   const result = await fetch('http://java-service:8080/calculate', {
 *     method: 'POST',
 *     body: JSON.stringify({ items, ivaRate: 0.19 })
 *   });
 */
public class SaleService {

    // Tasa de IVA colombiana (19%)
    private static final BigDecimal IVA_RATE = new BigDecimal("0.19");

    /**
     * Calcula los totales de una venta
     * 
     * @param items Lista de ítems del carrito
     * @return SaleSummary con subtotal, IVA y total
     */
    public SaleSummary calculateTotals(List<SaleItem> items) {
        if (items == null || items.isEmpty()) {
            throw new IllegalArgumentException("La venta debe tener al menos un ítem");
        }

        BigDecimal subtotal = BigDecimal.ZERO;

        for (SaleItem item : items) {
            validateSaleItem(item);
            BigDecimal itemSubtotal = item.getUnitPrice()
                .multiply(new BigDecimal(item.getQuantity()))
                .setScale(2, RoundingMode.HALF_UP);
            subtotal = subtotal.add(itemSubtotal);
        }

        BigDecimal iva = subtotal.multiply(IVA_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(iva).setScale(2, RoundingMode.HALF_UP);

        return new SaleSummary(subtotal, iva, total);
    }

    /**
     * Calcula el cambio a devolver al cliente
     * 
     * @param totalAmount  Total de la venta
     * @param amountPaid   Monto recibido del cliente
     * @return Cambio a devolver
     */
    public BigDecimal calculateChange(BigDecimal totalAmount, BigDecimal amountPaid) {
        if (amountPaid.compareTo(totalAmount) < 0) {
            throw new IllegalArgumentException(
                "Monto insuficiente. Se debe: " + totalAmount + ", se recibió: " + amountPaid
            );
        }
        return amountPaid.subtract(totalAmount).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Aplica descuento porcentual a un ítem
     * 
     * @param unitPrice       Precio unitario original
     * @param discountPercent Porcentaje de descuento (0-100)
     * @return Precio con descuento aplicado
     */
    public BigDecimal applyDiscount(BigDecimal unitPrice, double discountPercent) {
        if (discountPercent < 0 || discountPercent > 100) {
            throw new IllegalArgumentException("Descuento debe estar entre 0 y 100");
        }
        BigDecimal discount = new BigDecimal(discountPercent / 100.0);
        BigDecimal discountAmount = unitPrice.multiply(discount).setScale(2, RoundingMode.HALF_UP);
        return unitPrice.subtract(discountAmount);
    }

    /**
     * Valida que un ítem de venta sea correcto
     */
    private void validateSaleItem(SaleItem item) {
        if (item.getProductId() == null) throw new IllegalArgumentException("ID de producto requerido");
        if (item.getQuantity() <= 0) throw new IllegalArgumentException("Cantidad debe ser mayor a 0");
        if (item.getUnitPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Precio no puede ser negativo");
        }
    }

    /**
     * Genera número de factura único
     * Formato: F-YYYYMMDD-XXXX
     */
    public String generateInvoiceNumber(int saleId) {
        String date = new java.text.SimpleDateFormat("yyyyMMdd").format(new Date());
        return String.format("F-%s-%04d", date, saleId);
    }

    // ── INNER CLASSES (modelos de datos) ────────────────

    public static class SaleItem {
        private Integer productId;
        private int quantity;
        private BigDecimal unitPrice;

        public SaleItem(Integer productId, int quantity, BigDecimal unitPrice) {
            this.productId = productId;
            this.quantity = quantity;
            this.unitPrice = unitPrice;
        }

        public Integer getProductId() { return productId; }
        public int getQuantity() { return quantity; }
        public BigDecimal getUnitPrice() { return unitPrice; }
    }

    public static class SaleSummary {
        private final BigDecimal subtotal;
        private final BigDecimal iva;
        private final BigDecimal total;

        public SaleSummary(BigDecimal subtotal, BigDecimal iva, BigDecimal total) {
            this.subtotal = subtotal;
            this.iva = iva;
            this.total = total;
        }

        public BigDecimal getSubtotal() { return subtotal; }
        public BigDecimal getIva() { return iva; }
        public BigDecimal getTotal() { return total; }

        @Override
        public String toString() {
            return String.format("SaleSummary{subtotal=%s, iva=%s, total=%s}", subtotal, iva, total);
        }
    }
}
