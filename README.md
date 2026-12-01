# FoodLocal · PMV v0.1 (catálogo del día con pedido por WhatsApp)

Proyecto Integradora · UTHH · Bina 01, Grupo B · Versión v0.1 · 1 de diciembre de 2026

**Enlace del PMV publicado:** https://alangomez0605.github.io/foodlocal-pmv/

**Repositorio:** https://github.com/AlanGomez0605/foodlocal-pmv

## Qué es
Un catálogo web estático para un negocio de comida pequeño. Es el producto mínimo del experimento *concierge* del mes 2:
el negocio manda su oferta del día por WhatsApp, **el equipo la publica a mano** en `menu.js`, y el cliente arma su pedido
y lo envía por WhatsApp al negocio. FoodLocal no guarda pedidos, no hay cuentas, no hay pagos ni entregas organizadas.

Hipótesis que pone a prueba (mes 2): H1, los negocios envían su oferta sin que se la pidan; H2, el equipo dedica 10 minutos
o menos por día-negocio. Este PMV es el instrumento de publicación; **no mide por sí mismo ninguna de las dos hipótesis**
(eso se registra en la bitácora).

## Recorrido central (entrada, acción y resultado)
1. **Entrada:** la persona abre el enlace y ve el menú del día de un negocio (platillos, precios y si están disponibles o agotados).
2. **Acción:** agrega platillos, elige la hora de recogida y, si quiere, escribe una nota para la cocina.
3. **Resultado comprobable:** la página muestra la vista previa del mensaje con el total correcto y abre WhatsApp con el pedido ya redactado.

### Ruta de demostración (3 minutos)
1. Abrir la página. Se ve la franja «Datos de demostración».
2. Tocar **Agregar** dos veces en *Mole rojo* y una vez en *Agua de horchata*. El total debe ser **$125**.
3. Dejar la hora de recogida en **14:00** y escribir en la nota: `sin cebolla.`
4. Tocar **Enviar pedido por WhatsApp**. La vista previa debe decir exactamente:

```
¡Hola! Pedido desde FoodLocal:
• 2x Mole rojo ($110)
• 1x Agua de horchata ($15)
Total: $125
Recoger a las 14:00
Nota: sin cebolla.
¡Gracias!
```
5. Tocar **Abrir WhatsApp**. En esta versión de demostración no hay un número publicado, así que WhatsApp deja elegir el contacto.

### Errores básicos que se atienden
- Carrito vacío: avisa «Agrega al menos un platillo.» y no abre el mensaje.
- Hora fuera del horario del negocio (11:00 a 18:00) o sin hora: avisa y no continúa.
- Platillo agotado (*Tamales oaxaqueños*): el botón está desactivado; no se puede pedir.
- Nota de más de 140 caracteres: avisa.
- Máximo 10 unidades por platillo.
- Si no carga `menu.js`: muestra «No se pudo cargar la oferta del día».

## Qué hace el software y qué hace el equipo
| Software (esta página) | Trabajo manual del equipo |
|---|---|
| Mostrar la oferta de `menu.js` | Recibir la oferta del negocio por WhatsApp |
| Calcular el total y validar el pedido | Capturar precios y disponibilidad en el formulario de `admin.html` (o en `menu.js`) y pegar el resultado en GitHub, con revisión de una segunda persona |
| Armar el mensaje y abrir WhatsApp | Confirmar al negocio «Ya está publicado» |
| Mostrar «sin confirmar» si la oferta no es de hoy | Registrar la jornada en la bitácora (hora, minutos, incidentes) |
| `admin.html`: validar los datos y escribir el texto de `menu.js` (no publica ni guarda nada) | |

## Cómo actualizar la oferta del día (operación manual)
### Con el generador `admin.html` (recomendado)
1. Abrir `admin.html` (la misma dirección del sitio, terminada en `/admin.html`). El formulario arranca con la oferta publicada, la fecha y la hora de ahora.
2. Cambiar lo necesario: marcar o desmarcar *Disponible hoy*, corregir precios, agregar o quitar platillos. Para un negocio real, desmarcar *Son datos de demostración*.
3. Tocar **Generar menu.js**. Si hay errores (nombre vacío, precio inválido, horario al revés…), la página los lista y no genera nada; los avisos no bloquean.
4. Tocar **Copiar texto**. En GitHub, abrir `menu.js`, tocar el lápiz (*Edit this file*), borrar todo, pegar y *Commit changes*.
5. Esperar uno o dos minutos y revisar los precios en la página publicada (segunda persona) antes de avisar al negocio.

`admin.html` **no publica nada, no guarda nada y no pide contraseñas**: solo valida y arma el texto. Lo que protege la publicación es que únicamente quien tenga permiso de escritura en el repositorio puede cambiar `menu.js`.

### A mano (sin el generador)
1. En GitHub, abrir el archivo `menu.js` y tocar el lápiz (*Edit this file*).
2. Cambiar `fecha` (AAAA-MM-DD), `actualizado` (HH:MM), y los platillos: `nombre`, `precio` (número, sin `$`), `descripcion` y `disponible` (`true` o `false`).
3. Para un negocio real, poner `demo: false`. La página mostrará «Oferta actualizada hoy a las HH:MM»; si `fecha` no es hoy, mostrará «Sin confirmar».
4. Guardar con *Commit changes*. La página se actualiza en uno o dos minutos.
5. Revisar los precios en la página publicada (segunda persona) antes de avisar al negocio.

## Roles de acceso
| Rol | Qué puede hacer en la v0.1 |
|---|---|
| Cliente | Acceso público, sin cuenta: ve el menú, arma el pedido y lo envía por WhatsApp. |
| Negocio (dueño o encargado) | No entra al sitio: manda su oferta por WhatsApp y el equipo la publica. Puede pedir su baja y la exportación de su menú. |
| Administrador (equipo FoodLocal) | Tiene permiso de escritura en el repositorio: da de alta negocios con su consentimiento, genera el texto de `menu.js` con `admin.html` (o lo edita a mano), lo publica, revisa precios y retira ofertas. |

La lectura del sitio es pública, incluida la página `admin.html`: cualquiera puede abrirla, pero solo arma texto y no cambia nada del sitio. Solo quien tenga permiso de escritura en el repositorio puede cambiar la oferta; no hay contraseñas ni claves en el código. El acceso propio de cada negocio para publicar (panel de autoservicio, con cuentas y permisos por negocio) queda para una versión posterior y solo se programa si H1 se cumple.

## Archivos
| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura de la página |
| `styles.css` | Estilos (móvil primero) |
| `menu.js` | **Oferta del día** (lo único que cambia cada mañana; se genera con `admin.html` o se edita a mano) |
| `logic.js` | Reglas del pedido: total, validaciones y mensaje (sin DOM) |
| `app.js` | Interfaz: pinta el menú y el carrito y conecta los botones |
| `pruebas.js` | Pruebas automáticas de `logic.js` (`node pruebas.js`) |
| `admin.html`, `admin.css` | Generador de la oferta del día: herramienta del equipo, no la ve el cliente |
| `admin-logic.js` | Reglas del generador: validar datos y escribir el texto de `menu.js` (sin DOM) |
| `admin.js` | Interfaz del generador: formulario, errores, copiar y descargar |
| `pruebas_admin.js` | Pruebas automáticas de `admin-logic.js` (`node pruebas_admin.js`) |

No hay dependencias, base de datos, claves, tokens ni variables de entorno. No se necesita instalar nada.

## Cómo publicarlo (GitHub Pages)
1. En github.com: **New repository** → nombre `foodlocal-pmv` → *Public* → *Create repository*.
2. *uploading an existing file*: arrastrar los archivos de esta carpeta (sin la carpeta superior) → *Commit changes*.
3. *Settings* → *Pages* → *Source*: **Deploy from a branch** → rama `main`, carpeta `/ (root)` → *Save*.
4. Esperar uno o dos minutos. La URL será `https://<usuario>.github.io/foodlocal-pmv/`.
5. Abrirla desde otro celular y sin iniciar sesión, y repetir la ruta de demostración.

## Cómo probarlo en la computadora
- Abrir `index.html` con doble clic (funciona sin servidor).
- Pruebas de la lógica del pedido: `node pruebas.js` (16 pruebas).
- Pruebas del generador: `node pruebas_admin.js` (20 pruebas; una de ellas comprueba que el texto generado con la oferta publicada es idéntico, letra por letra, a `menu.js`).
- Generador: abrir `admin.html` con doble clic.

## Privacidad y límites
- La página no usa cookies, análisis ni formularios que envíen datos. El carrito vive solo en la memoria de la página.
- `admin.html` tampoco guarda ni envía nada (sin almacenamiento local, cookies ni peticiones): lo escrito se pierde al cerrar la página. Lleva la etiqueta `noindex` para que los buscadores no la listen; eso no la oculta, solo es un aviso a los buscadores.
- No se pide nombre, teléfono ni dirección. Al abrir WhatsApp, el cliente comparte su número con el negocio, como en cualquier mensaje.
- En la demostración **no se publica ningún número de teléfono**; en un negocio real, el número se escribe en `menu.js` solo con su autorización.
- Los datos del negocio, platillos y precios de esta versión son de demostración y están marcados como tales.
- Límites de v0.1: un solo negocio por página, solo recoger en el local, sin pagos, sin cuentas, sin panel de autoservicio, sin versión instalable (PWA).
  Estos puntos quedan fuera a propósito: el ciclo de aprendizaje prueba primero si los negocios mantienen su oferta (H1).

## Versiones
| Versión | Fecha | Cambios |
|---|---|---|
| v0.1 | 2026-12-01 | Primera versión publicable: menú, carrito, validaciones, vista previa y envío por WhatsApp. |
| v0.1 (ajuste) | 2026-12-01 | Se agrega `admin.html`, el generador de `menu.js` para el equipo. No cambia lo que ve el cliente. |
