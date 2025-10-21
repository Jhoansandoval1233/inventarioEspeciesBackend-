import pool from "../config/db.js";

export const HomeModel = {
  async getEspecies() {
    const [rows] = await pool.query(`
      SELECT 
        SUM(CASE WHEN especie = 'Ovino' THEN 1 ELSE 0 END) AS ovinos,
        SUM(CASE WHEN especie = 'Caprino' THEN 1 ELSE 0 END) AS caprinos,
        SUM(CASE WHEN especie = 'Porcino' THEN 1 ELSE 0 END) AS cerdos
      FROM especies_menores
    `);
    return rows[0];
  },

  async getLotes() {
    const [rows] = await pool.query(`
      SELECT 
        SUM(CASE WHEN tipo = 'Levante' THEN cantidad ELSE 0 END) AS totalGallinasLevante,
        SUM(CASE WHEN tipo = 'Ponedora' THEN cantidad ELSE 0 END) AS totalGallinasPonedoras,
        SUM(CASE WHEN tipo = 'Criolla' THEN cantidad ELSE 0 END) AS totalGallinasCriollas
      FROM lotes_gallinas
    `);
    return rows[0];
  },

  async getProduccion(periodo) {
  let rango = "";
  switch (periodo) {
    case "mensual":
      rango = "INTERVAL 1 MONTH";
      break;
    case "anual":
      rango = "INTERVAL 1 YEAR";
      break;
    default:
      rango = "INTERVAL 7 DAY";
      break;
  }

  const [rows] = await pool.query(`
    SELECT 
      DATE(fecha) AS fecha,
      SUM(CASE WHEN tipo = 'Huevos' THEN cantidad ELSE 0 END) AS huevos,
      SUM(CASE WHEN tipo = 'Leche' THEN cantidad ELSE 0 END) AS leche
    FROM produccion
    WHERE fecha >= DATE_SUB(CURDATE(), ${rango})
    GROUP BY DATE(fecha)
    ORDER BY fecha ASC
  `);
  return rows;
},

  async getTratamientosPendientes() {
    const [rows] = await pool.query(`
      SELECT COUNT(*) AS pendientes
      FROM tratamientos
      WHERE fecha >= CURDATE()
    `);
    return rows[0].pendientes;
  },

  async getAlertas() {
    const [rows] = await pool.query(`
      SELECT id_alerta, tipo, mensaje, fecha_creacion AS fecha
      FROM alertas_notificaciones
      WHERE estado = 'Pendiente'
      ORDER BY fecha_creacion DESC
      LIMIT 5
    `);
    return rows;
  },

  async getAuditoria() {
    const [rows] = await pool.query(`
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
    return rows;
  },

  async getMedicamentos() {
    const [rows] = await pool.query(`
      SELECT id_medicamento, nombre, stock
      FROM medicamentos
      ORDER BY fecha_registro DESC
      LIMIT 5
    `);
    return rows;
  },

  async getMovimientos() {
    const [rows] = await pool.query(`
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
    return rows;
  }
};
