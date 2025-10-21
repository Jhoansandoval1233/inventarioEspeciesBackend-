import pool from "../config/db.js";

const UserModel = {
  async getAll() {
    const [rows] = await pool.query("SELECT * FROM usuarios");
    return rows;
  },

  async getById(id) {
    const [rows] = await pool.query(
      "SELECT * FROM usuarios WHERE id_usuario = ?",
      [id]
    );
    return rows[0];
  },

  async getByCorreo(correo) {
    const [rows] = await pool.query(
      "SELECT * FROM usuarios WHERE correo = ?",
      [correo]
    );
    return rows[0];
  },

  async create(user) {
    const { nombre, correo, password, rol, estado } = user;

    // Validar correo duplicado
    const [existing] = await pool.query(
      "SELECT * FROM usuarios WHERE correo = ?",
      [correo]
    );
    if (existing.length > 0) throw new Error("Correo ya registrado");

    // Insertar usuario (password ya viene hasheado desde el controller)
    const [result] = await pool.query(
      "INSERT INTO usuarios (nombre, correo, password, rol, estado) VALUES (?, ?, ?, ?, ?)",
      [nombre, correo, password, rol, estado || "Activo"]
    );

    return {
      id: result.insertId,
      nombre,
      correo,
      rol,
      estado: estado || "Activo",
    };
  },

  async update(id, user) {
    const { nombre, correo, password, rol, estado } = user;
    await pool.query(
      "UPDATE usuarios SET nombre=?, correo=?, password=?, rol=?, estado=? WHERE id_usuario=?",
      [nombre, correo, password, rol, estado, id]
    );
    return { id, ...user };
  },

  async updatePassword(id, hashedPassword) {
    await pool.query(
      "UPDATE usuarios SET password=? WHERE id_usuario=?",
      [hashedPassword, id]
    );
    return { id, message: "Contraseña actualizada" };
  },

  async remove(id) {
    await pool.query("DELETE FROM usuarios WHERE id_usuario=?", [id]);
    return { message: "Usuario eliminado" };
  },
};

export default UserModel;
