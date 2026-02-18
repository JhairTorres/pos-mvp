package com.pos.services;

import java.math.BigDecimal;
import java.util.*;

/**
 * InventoryService - Lógica de gestión de inventario
 * 
 * Maneja validaciones de stock, alertas de reposición y
 * cálculo de valor del inventario.
 */
public class InventoryService {

    /**
     * Verifica si hay stock suficiente para una lista de ítems
     * 
     * @param requestedItems  Mapa producto_id -> cantidad solicitada
     * @param currentStock    Mapa producto_id -> stock actual
     * @return Lista de productos con stock insuficiente
     */
    public List<StockAlert> checkStockAvailability(
            Map<Integer, Integer> requestedItems,
            Map<Integer, Integer> currentStock) {

        List<StockAlert> alerts = new ArrayList<>();

        for (Map.Entry<Integer, Integer> entry : requestedItems.entrySet()) {
            Integer productId = entry.getKey();
            int requested = entry.getValue();
            int available = currentStock.getOrDefault(productId, 0);

            if (available < requested) {
                alerts.add(new StockAlert(productId, requested, available, StockAlert.AlertType.INSUFFICIENT));
            }
        }
        return alerts;
    }

    /**
     * Identifica productos que necesitan reposición (bajo stock mínimo)
     * 
     * @param products Lista de productos con su stock actual y mínimo
     * @return Lista de alertas de reposición
     */
    public List<StockAlert> getLowStockAlerts(List<ProductStock> products) {
        List<StockAlert> alerts = new ArrayList<>();

        for (ProductStock p : products) {
            if (p.getCurrentStock() <= p.getMinStock()) {
                StockAlert.AlertType type = p.getCurrentStock() == 0
                    ? StockAlert.AlertType.OUT_OF_STOCK
                    : StockAlert.AlertType.LOW_STOCK;
                alerts.add(new StockAlert(p.getProductId(), p.getMinStock(), p.getCurrentStock(), type));
            }
        }
        return alerts;
    }

    /**
     * Calcula el valor total del inventario
     * 
     * @param products Lista de productos con precio y stock
     * @return Valor total del inventario
     */
    public BigDecimal calculateInventoryValue(List<ProductStock> products) {
        return products.stream()
            .map(p -> p.getPurchasePrice().multiply(new BigDecimal(p.getCurrentStock())))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    // ── MODELOS ─────────────────────────────────────────

    public static class ProductStock {
        private final int productId;
        private final String nombre;
        private final int currentStock;
        private final int minStock;
        private final BigDecimal purchasePrice;

        public ProductStock(int productId, String nombre, int currentStock, int minStock, BigDecimal purchasePrice) {
            this.productId = productId;
            this.nombre = nombre;
            this.currentStock = currentStock;
            this.minStock = minStock;
            this.purchasePrice = purchasePrice;
        }

        public int getProductId() { return productId; }
        public String getNombre() { return nombre; }
        public int getCurrentStock() { return currentStock; }
        public int getMinStock() { return minStock; }
        public BigDecimal getPurchasePrice() { return purchasePrice; }
    }

    public static class StockAlert {
        public enum AlertType { INSUFFICIENT, LOW_STOCK, OUT_OF_STOCK }

        private final int productId;
        private final int requestedOrMin;
        private final int available;
        private final AlertType type;

        public StockAlert(int productId, int requestedOrMin, int available, AlertType type) {
            this.productId = productId;
            this.requestedOrMin = requestedOrMin;
            this.available = available;
            this.type = type;
        }

        public int getProductId() { return productId; }
        public int getRequestedOrMin() { return requestedOrMin; }
        public int getAvailable() { return available; }
        public AlertType getType() { return type; }

        @Override
        public String toString() {
            return String.format("StockAlert{productId=%d, type=%s, available=%d, required=%d}",
                productId, type, available, requestedOrMin);
        }
    }
}
