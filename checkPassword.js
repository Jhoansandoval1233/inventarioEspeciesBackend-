import bcrypt from "bcrypt";

const hash = "$10$H8nmZf2vhcOFBjvWjiDBIexfwugD2qODBj4XeFCWEX..OTl7kDXnq";
const passwordIngresada = "123456";

const verificar = async () => {
  const esValida = await bcrypt.compare(passwordIngresada, hash);
  console.log("¿La contraseña es válida?:", esValida);
};

verificar();
