package com.pos.services;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * ReportService - Lógica de negocio para generación de reportes
 * 
 * Procesa datos de ventas para generar estadísticas diarias y mensuales.
 * Los datos de entrada provienen de la BD vía el backend Node.js.
 * 
 * INTEGRACIÓN CON NODE.JS:
 *   POST http://java-service:8080/reports/calculate
 *   Body: { ventasData: [...], tipo: "diario"|"mensual" }
 */
public class ReportService {

    /**
     * Genera reporte diario a partir de lista de ventas
     * 
     * @param ventas Lista de ventas del día
     * @return DailyReport con estadísticas calculadas
     */
    public DailyReport generateDailyReport(List<SaleRecord> ventas, LocalDate date) {
        if (ventas == null) ventas = new ArrayList<>();

        BigDecimal totalVentas = BigDecimal.ZERO;
        BigDecimal totalIva = BigDecimal.ZERO;
        Map<String, ProductStats> productMap = new HashMap<>();

        for (SaleRecord venta : ventas) {
            totalVentas = totalVentas.add(venta.getTotal());
            totalIva = totalIva.add(venta.getIva());

            for (SaleRecord.ItemDetail item : venta.getItems()) {
                productMap.merge(item.getNombre(),
                    new ProductStats(item.getNombre(), item.getCantidad(), item.getSubtotal()),
                    (existing, newVal) -> {
                        existing.addQuantity(newVal.getCantidad());
                        existing.addRevenue(newVal.getRevenue());
                        return existing;
                    }
                );
            }
        }

        BigDecimal ticketPromedio = ventas.isEmpty() ? BigDecimal.ZERO :
            totalVentas.divide(new BigDecimal(ventas.size()), 2, RoundingMode.HALF_UP);

        // Top productos por cantidad
        List<ProductStats> topProductos = new ArrayList<>(productMap.values());
        topProductos.sort((a, b) -> Integer.compare(b.getCantidad(), a.getCantidad()));
        if (topProductos.size() > 10) topProductos = topProductos.subList(0, 10);

        return new DailyReport(date, totalVentas, totalIva, ventas.size(), ticketPromedio, topProductos);
    }

    /**
     * Genera reporte mensual consolidando datos por día
     */
    public MonthlyReport generateMonthlyReport(List<SaleRecord> ventas, int year, int month) {
        Map<LocalDate, List<SaleRecord>> porDia = new TreeMap<>();

        for (SaleRecord v : ventas) {
            LocalDate dia = v.getFecha().toLocalDate();
            porDia.computeIfAbsent(dia, k -> new ArrayList<>()).add(v);
        }

        List<DailyReport> reportesDiarios = new ArrayList<>();
        for (Map.Entry<LocalDate, List<SaleRecord>> entry : porDia.entrySet()) {
            reportesDiarios.add(generateDailyReport(entry.getValue(), entry.getKey()));
        }

        BigDecimal totalMes = reportesDiarios.stream()
            .map(DailyReport::getTotalVentas)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        int mejorDia = reportesDiarios.stream()
            .max(Comparator.comparing(DailyReport::getTotalVentas))
            .map(r -> r.getFecha().getDayOfMonth())
            .orElse(0);

        return new MonthlyReport(year, month, totalMes, ventas.size(), reportesDiarios, mejorDia);
    }

    // ── MODELOS DE DATOS ────────────────────────────────

    public static class SaleRecord {
        private final java.time.LocalDateTime fecha;
        private final BigDecimal total;
        private final BigDecimal iva;
        private final List<ItemDetail> items;

        public SaleRecord(java.time.LocalDateTime fecha, BigDecimal total, BigDecimal iva, List<ItemDetail> items) {
            this.fecha = fecha;
            this.total = total;
            this.iva = iva;
            this.items = items;
        }

        public java.time.LocalDateTime getFecha() { return fecha; }
        public BigDecimal getTotal() { return total; }
        public BigDecimal getIva() { return iva; }
        public List<ItemDetail> getItems() { return items; }

        public static class ItemDetail {
            private final String nombre;
            private final int cantidad;
            private final BigDecimal subtotal;

            public ItemDetail(String nombre, int cantidad, BigDecimal subtotal) {
                this.nombre = nombre;
                this.cantidad = cantidad;
                this.subtotal = subtotal;
            }
            public String getNombre() { return nombre; }
            public int getCantidad() { return cantidad; }
            public BigDecimal getSubtotal() { return subtotal; }
        }
    }

    public static class ProductStats {
        private final String nombre;
        private int cantidad;
        private BigDecimal revenue;

        public ProductStats(String nombre, int cantidad, BigDecimal revenue) {
            this.nombre = nombre;
            this.cantidad = cantidad;
            this.revenue = revenue;
        }

        public void addQuantity(int q) { this.cantidad += q; }
        public void addRevenue(BigDecimal r) { this.revenue = this.revenue.add(r); }

        public String getNombre() { return nombre; }
        public int getCantidad() { return cantidad; }
        public BigDecimal getRevenue() { return revenue; }
    }

    public static class DailyReport {
        private final LocalDate fecha;
        private final BigDecimal totalVentas;
        private final BigDecimal totalIva;
        private final int numTransacciones;
        private final BigDecimal ticketPromedio;
        private final List<ProductStats> topProductos;

        public DailyReport(LocalDate fecha, BigDecimal totalVentas, BigDecimal totalIva,
                           int numTransacciones, BigDecimal ticketPromedio, List<ProductStats> topProductos) {
            this.fecha = fecha;
            this.totalVentas = totalVentas;
            this.totalIva = totalIva;
            this.numTransacciones = numTransacciones;
            this.ticketPromedio = ticketPromedio;
            this.topProductos = topProductos;
        }

        public LocalDate getFecha() { return fecha; }
        public BigDecimal getTotalVentas() { return totalVentas; }
        public BigDecimal getTotalIva() { return totalIva; }
        public int getNumTransacciones() { return numTransacciones; }
        public BigDecimal getTicketPromedio() { return ticketPromedio; }
        public List<ProductStats> getTopProductos() { return topProductos; }
    }

    public static class MonthlyReport {
        private final int year;
        private final int month;
        private final BigDecimal totalMes;
        private final int totalTransacciones;
        private final List<DailyReport> reportesDiarios;
        private final int mejorDia;

        public MonthlyReport(int year, int month, BigDecimal totalMes, int totalTransacciones,
                             List<DailyReport> reportesDiarios, int mejorDia) {
            this.year = year;
            this.month = month;
            this.totalMes = totalMes;
            this.totalTransacciones = totalTransacciones;
            this.reportesDiarios = reportesDiarios;
            this.mejorDia = mejorDia;
        }

        public int getYear() { return year; }
        public int getMonth() { return month; }
        public BigDecimal getTotalMes() { return totalMes; }
        public int getTotalTransacciones() { return totalTransacciones; }
        public List<DailyReport> getReportesDiarios() { return reportesDiarios; }
        public int getMejorDia() { return mejorDia; }
    }
}
