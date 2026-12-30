# Tórrez Blendz

Sitio de una sola página para la barbería Tórrez Blendz, en inglés y español. El cliente llena una etiqueta y su cita sale como mensaje de texto.

> **No publicar todavía.** Falta la foto propia de la portada.

## Ver el sitio

Abre `index.html` con doble clic. No hay que instalar nada. Las letras vienen de Google Fonts, así que sin internet se ven distintas.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | Las secciones de la página |
| `css/styles.css` | Colores, letras y líneas |
| `js/data.js` | Precios, horarios, textos, teléfono, correo e Instagram |
| `js/main.js` | Etiqueta, idioma, horario, lista de precios y selector de fade y barba |
| `img/` | Las cinco fotos y las imágenes del selector |

## Cambiar precios, horarios o textos

Todo está en `js/data.js`.

- **Precio:** cambia `price`. El nombre ("FADE $25") y la etiqueta se actualizan solos. Con `null` dice "pregunta el precio".
- **Horario:** usa formato de 24 horas, como `["14:30", "21:00"]`. `"all"` es todo el día y `null` es cerrado. Los días cerrados salen tachados en el calendario.
- **Calendario:** `calendar` dice el primer y el último día que se pueden escoger. Ahora es todo 2027; para 2028 hay que cambiar `to`.
- **Textos:** cada uno está dos veces, en `en` y en `es`. Cambia los dos. Deja igual lo que va entre llaves, como `{name}`.

Si cambias el teléfono, cámbialo también en `index.html`: sale en la descripción de la página y en el aviso para navegadores sin JavaScript.

## Cambiar las fotos

Guarda las nuevas en `img/` con el mismo nombre y reemplaza las anteriores. Cada una debe pesar menos de 300 KB.

| Archivo | Formato | Qué es |
|---|---|---|
| `portada.jpg` | horizontal 3:2 | Temporal: [Pexels 8552626](https://www.pexels.com/photo/close-up-shot-of-barbershop-tools-8552626/) |
| `corte-clasico.jpg` | vertical 4:5 | Foto de Marvin |
| `corte-low.jpg` | vertical 4:5 | Foto de Marvin |
| `corte-mid.jpg` | vertical 4:5 | Foto de Marvin |
| `corte-high.jpg` | vertical 4:5 | Foto de Marvin |

- Toma los cortes de perfil, mirando a la derecha y con el mismo fondo. `corte-clasico.jpg` y `corte-mid.jpg` están volteadas para que todos miren al mismo lado. Recórtalos para que las cabezas queden del mismo tamaño y a la misma altura.
- Si la portada nueva es clara o sobre kraft, borra `hero-dark` en `index.html` para que el texto vuelva a negro.
- Pide permiso a cada cliente que salga. Si es menor, a su papá o mamá.

### Imágenes del selector de fade

`fade-taper.jpg`, `fade-low.jpg`, `fade-mid.jpg` y `fade-high.jpg` muestran un maniquí hecho con Gemini. No son cortes de la barbería y no van en la sección de cortes.

Miden 880 × 984 px y están alineadas entre sí. Si cambias una, cambia las cuatro.

### Imágenes con barba

Cada fade con barba es una imagen aparte, del mismo maniquí y tamaño. Guárdala en `img/` con este nombre y aparece sola: `<fade>-barba-<barba>.jpg`, por ejemplo `high-barba-llena.jpg`.

- Fade: `taper`, `low`, `mid` o `high`
- Barba: `corta`, `fade`, `llena` o `candado`

Ya están las 16. Si falta una, el selector muestra ese fade sin barba.

La barba sola cuesta $15 y con corte $35. El precio junto es `withBeard`, en `js/data.js`. Si lo cambias, cambia también la nota de `beard` (`noteEn` y `noteEs`).

## Cómo funcionan las citas

"Mandar por mensaje" abre la app de mensajes del cliente con el texto ya escrito al 608-217-6090. El cliente lo manda y el barbero confirma la hora.

El sitio no guarda datos ni sabe qué horas están ocupadas. En una computadora sin app de mensajes, el cliente puede copiar el texto o llamar.

## Antes de publicar

- [x] Fotos propias de los cortes
- [x] Permiso de los cuatro clientes que salen (si es menor, de su papá o mamá)
- [ ] Cambiar la portada por una foto propia
- [ ] Confirmar que el viernes también es de 9:00 AM a 7:30 PM
- [ ] Confirmar con Marvin qué barbas hace
- [x] Mensaje en Android: abre la app, también desde Instagram
- [ ] Probar en Android: idioma, copiar y llamada
- [ ] Probar en un iPhone: idioma, mensaje, copiar y llamada
- [ ] Enseñárselo a Marvin y corregir
- [ ] Quitar la línea `noindex` de `index.html`, para que salga en Google
- [ ] Subirlo a Cloudflare Pages y conectar el dominio

## Contacto

Marvin Torres · 608-217-6090 · torrezblendz@gmail.com · [@marvinnnn.t](https://www.instagram.com/marvinnnn.t/)
