import pool from "../config/db.js";

export const getHomeStats = async (req, res) => {
  try {
    const { periodo = "semanal" } = req.query;

    // 🔹 Determinar condición de fecha según el periodo
    let condicionFecha = "";
    switch (periodo) {
      case "mensual":
        condicionFecha = "fecha >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)";
        break;
      case "anual":
        condicionFecha = "fecha >= DATE_SUB(CURDATE(), INTERVAL 1 YEAR)";
        break;
      default:
        condicionFecha = "fecha >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)";
        break;
    }

    // 1️⃣ Especies menores
    const [especies] = await pool.query(`
      SELECT 
        SUM(CASE WHEN especie = 'Ovino' THEN 1 ELSE 0 END) AS ovinos,
        SUM(CASE WHEN especie = 'Caprino' THEN 1 ELSE 0 END) AS caprinos,
        SUM(CASE WHEN especie = 'Porcino' THEN 1 ELSE 0 END) AS cerdos
      FROM especies_menores
    `);

    // 2️⃣ Lotes de gallinas
    const [lotes] = await pool.query(`
      SELECT 
        SUM(CASE WHEN tipo = 'Levante' THEN cantidad ELSE 0 END) AS totalGallinasLevante,
        SUM(CASE WHEN tipo = 'Ponedora' THEN cantidad ELSE 0 END) AS totalGallinasPonedoras,
        SUM(CASE WHEN tipo = 'Criolla' THEN cantidad ELSE 0 END) AS totalGallinasCriollas
      FROM lotes_gallinas
    `);

    // 3️⃣ Producción agrupada por día según el rango (para gráfico)
    const [produccionPorDia] = await pool.query(`
      SELECT 
        DATE(fecha) AS fecha,
        SUM(CASE WHEN tipo = 'Huevos' THEN cantidad ELSE 0 END) AS huevos,
        SUM(CASE WHEN tipo = 'Leche' THEN cantidad ELSE 0 END) AS leche
      FROM produccion
      WHERE ${condicionFecha}
      GROUP BY DATE(fecha)
      ORDER BY fecha ASC
    `);

    // 🔹 Calcular totales de producción en el rango
    const [produccionTotales] = await pool.query(`
      SELECT 
        SUM(CASE WHEN tipo = 'Huevos' THEN cantidad ELSE 0 END) AS huevos,
        SUM(CASE WHEN tipo = 'Leche' THEN cantidad ELSE 0 END) AS leche
      FROM produccion
      WHERE ${condicionFecha}
    `);

    // 4️⃣ Tratamientos pendientes
    const [tratamientosPendientes] = await pool.query(`
      SELECT COUNT(*) AS pendientes
      FROM tratamientos
      WHERE fecha >= CURDATE()
    `);

    // 5️⃣ Alertas activas
    const [alertas] = await pool.query(`
      SELECT id_alerta, tipo, mensaje, fecha_creacion AS fecha
      FROM alertas_notificaciones
      WHERE estado = 'Pendiente'
      ORDER BY fecha_creacion DESC
      LIMIT 5
    `);

    // 6️⃣ Auditoría
    const [auditoria] = await pool.query(`
      SELECT 
        a.id_auditoria,
        a.tabla_afectada AS tabla,
        a.accion,
        a.descripcion,
        u.nombre AS usuario,
        a.fecha
      FROM auditoria a
      LEFT JOIN usuarios u ON u.id_usuario = a.id_usuario
      ORDER BY a.fecha DESC
      LIMIT 6
    `);

    // 7️⃣ Medicamentos
    const [medicamentos] = await pool.query(`
      SELECT id_medicamento, nombre, stock
      FROM medicamentos
      ORDER BY fecha_registro DESC
      LIMIT 5
    `);

    // 8️⃣ Movimientos recientes
    const [movimientos] = await pool.query(`
      SELECT 
        tipo_movimiento AS tipo,
        IFNULL(e.especie, l.tipo) AS especie,
        1 AS cantidad,
        fecha_movimiento AS fecha
      FROM movimientos_animales m
      LEFT JOIN especies_menores e ON m.placa_sena = e.placa_sena
      LEFT JOIN lotes_gallinas l ON m.id_lote = l.id_lote
      ORDER BY fecha_movimiento DESC
      LIMIT 6
    `);

    // ✅ Enviar respuesta JSON al frontend
    res.json({
      periodo,
      especies: especies[0],
      lotes: lotes[0],
      produccion: {
        totales: produccionTotales[0], // ← Totales huevos/leche
        historial: produccionPorDia,   // ← Datos para gráfico
      },
      tratamientosPendientes: tratamientosPendientes[0].pendientes,
      alertas,
      auditoria,
      medicamentos,
      movimientos,
    });

  } catch (error) {
    console.error("❌ Error en /api/home:", error);
    res.status(500).json({ error: "Error al cargar los datos del home" });
  }
};
