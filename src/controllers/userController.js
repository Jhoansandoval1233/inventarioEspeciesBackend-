import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import UserModel from "../models/userModel.js";

const UserController = {
  async getAll(req, res) {
    try {
      const users = await UserModel.getAll();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: "Error al obtener usuarios" });
    }
  },

  async getById(req, res) {
    try {
      const { id } = req.params;
      const user = await UserModel.getById(id);
      if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Error al obtener usuario" });
    }
  },

  async create(req, res) {
    try {
      const { nombre, correo, password, rol, estado } = req.body;

      if (!nombre || !correo || !password || !rol) {
        return res.status(400).json({ error: "Faltan campos obligatorios" });
      }

      const existingUser = await UserModel.getByCorreo(correo);
      if (existingUser) {
        return res.status(400).json({ error: "Correo ya registrado" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = await UserModel.create({
        nombre,
        correo,
        password: hashedPassword,
        rol,
        estado: estado || "Activo",
      });

      res.status(201).json({
        message: "Usuario registrado correctamente",
        user: newUser, // ya devuelve { id, nombre, correo, rol, estado }
      });
    } catch (error) {
      console.error("Error al crear usuario:", error);
      res.status(500).json({ error: "Error al crear usuario" });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      let { nombre, correo, password, rol, estado } = req.body;

      // Si viene password, hashearla, si no, mantener la actual
      if (password) {
        password = await bcrypt.hash(password, 10);
      } else {
        const existingUser = await UserModel.getById(id);
        password = existingUser.password; // mantener contraseña actual
      }

      const updatedUser = await UserModel.update(id, {
        nombre,
        correo,
        password,
        rol,
        estado,
      });

      res.json({ message: "Usuario actualizado", user: updatedUser });
    } catch (error) {
      console.error("Error al actualizar usuario:", error);
      res.status(500).json({ error: "Error al actualizar usuario" });
    }
  },

  async remove(req, res) {
    try {
      const { id } = req.params;
      const result = await UserModel.remove(id);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "Error al eliminar usuario" });
    }
  },

  async login(req, res) {
    try {
      const { correo, password } = req.body;
      const user = await UserModel.getByCorreo(correo);

      if (!user) return res.status(404).json({ error: "Usuario no encontrado" });

      if (user.estado !== "Activo") {
        return res
          .status(403)
          .json({ error: "Usuario inactivo, contacte al administrador" });
      }

      const match = await bcrypt.compare(password, user.password);
      if (!match)
        return res.status(401).json({ error: "Credenciales incorrectas" });

      const token = jwt.sign(
        { id: user.id_usuario, correo: user.correo, rol: user.rol },
        process.env.JWT_SECRET || "mi_secreto",
        { expiresIn: "2h" }
      );

      res.json({
        message: "Login exitoso",
        token,
        user: {
          id: user.id_usuario,
          nombre: user.nombre,
          correo: user.correo,
          rol: user.rol,
          estado: user.estado,
        },
      });
    } catch (error) {
      console.error("Error en login:", error);
      res.status(500).json({ error: "Error en login" });
    }
  },

  async resetPassword(req, res) {
    try {
      const { correo, nuevaPassword } = req.body;

      if (!correo || !nuevaPassword) {
        return res.status(400).json({ error: "Faltan campos obligatorios" });
      }

      const user = await UserModel.getByCorreo(correo);
      if (!user) return res.status(404).json({ error: "Usuario no encontrado" });

      const hashedPassword = await bcrypt.hash(nuevaPassword, 10);

      await UserModel.updatePassword(user.id_usuario, hashedPassword);

      res.json({ message: "Contraseña actualizada correctamente" });
    } catch (error) {
      console.error("Error al restablecer contraseña:", error);
      res.status(500).json({ error: "Error en el servidor" });
    }
  },
};

export default UserController;
