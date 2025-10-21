import jwt from "jsonwebtoken";

export function verifyToken(req, res, next) {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) return res.status(403).json({ error: "Token requerido" });

  jwt.verify(token, "mi_secreto", (err, decoded) => {
    if (err) return res.status(401).json({ error: "Token inválido" });
    req.user = decoded;
    next();
  });
}
export const verificarRol = (rolesPermitidos) => {
  return (req, res, next) => {
    try {
      const { rol } = req.user; 

      if (!rolesPermitidos.includes(rol)) {
        return res.status(403).json({ mensaje: "Acceso denegado, rol insuficiente" });
      }

      next();
    } catch (error) {
      res.status(401).json({ mensaje: "Error de autorización" });
    }
  };
};