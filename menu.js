// =====================================================================
// FoodLocal · PMV v0.1 · OFERTA DEL DÍA
// Este es el ÚNICO archivo que cambia cada mañana (servicio concierge:
// el negocio manda su oferta por WhatsApp y el equipo la publica aquí).
// Se puede generar con admin.html o editar a mano (pasos: ver README.md).
//
// Reglas:
//  - precio: número en pesos, sin símbolo ($).
//  - disponible: false marca el platillo como "Agotado" (no se puede pedir).
//  - fecha: día de la oferta (AAAA-MM-DD). actualizado: hora en que se publicó (HH:MM).
//  - demo: true muestra el aviso de "datos de demostración".
//  - whatsapp: número del negocio con código de país (52 para México), solo dígitos.
//    Si está vacío, WhatsApp deja que la persona elija el contacto (así no se publica ningún teléfono).
// =====================================================================
window.FOODLOCAL_MENU = {
  version: "v0.1",
  demo: true,
  negocio: {
    codigo: "DEMO",
    nombre: "Cocina de Lupita (demostración)",
    giro: "Comida casera tradicional",
    direccion: "Calle Morelos #42, Col. Centro (dirección de demostración)",
    horario: { abre: "11:00", cierra: "18:00", dias: "Lunes a sábado" },
    whatsapp: ""
  },
  fecha: "2026-12-01",
  actualizado: "10:30",
  platillos: [
    {
      id: "mole-rojo",
      nombre: "Mole rojo",
      precio: 55,
      descripcion: "Receta poblana con pollo deshebrado, arroz rojo esponjado y frijolitos negros refritos.",
      disponible: true
    },
    {
      id: "enchiladas-verdes",
      nombre: "Enchiladas verdes",
      precio: 45,
      descripcion: "Tres piezas rellenas de pollo o queso, bañadas en salsa verde con crema, queso fresco y cebollita.",
      disponible: true
    },
    {
      id: "pozole",
      nombre: "Pozole",
      precio: 60,
      descripcion: "Caldo tradicional sazonado con carne de cerdo y maíz cacahuazintle. Incluye orégano, rábano y tostadas.",
      disponible: true
    },
    {
      id: "agua-horchata",
      nombre: "Agua de horchata",
      precio: 15,
      descripcion: "Agua fresca de arroz con canela natural y un toque ligero de vainilla (500 ml bien fría).",
      disponible: true
    },
    {
      id: "tamales-oaxaquenos",
      nombre: "Tamales oaxaqueños",
      precio: 35,
      descripcion: "Tamales de mole negro con pollo, envueltos en hoja de plátano.",
      disponible: false
    }
  ]
};
