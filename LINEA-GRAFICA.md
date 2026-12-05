# Línea gráfica de la web de Brandgo

Guía de diseño de las herramientas internas (Brandgo Documentos). Todo lo nuevo que se construya debe seguir estos parámetros.

**Estética 2026 · «app».** Desde el 5 de diciembre de 2026 el computador usa la misma estética del celular: un lienzo gris claro (`#F4F5F7`) con un tinte suave menta, azul y lavanda arriba, tarjetas blancas sin borde de 20 px con sombra suave, botones en píldora, filtros con la opción activa en negro y mosaicos pastel. Ya no hay marco de «panel flotante»; la barra lateral va directamente sobre el gris. Las reglas viven en `movil.css`: los colores al inicio, el bloque del celular (≤ 700 px) y el bloque «ESTÉTICA APP EN COMPUTADOR» (≥ 701 px).

> **Qué no cambia:** el logo, los avatares del equipo, los íconos 3D de las herramientas, la marca BRANDGO™ y el sello «Creatividad Sin Permiso». Los **PDF** (cotización 16:9 y cuenta de cobro) conservan su propia línea gráfica: Plus Jakarta Sans, fondo de puntos y tarjetas pastel.

Todo vive en `diseno.css`, que se carga después de `styles.css` en cada página. La capa **«ESTÉTICA 2026»**, al final del archivo, manda sobre todo lo anterior.

---

## 1. Principios

1. **Marco y panel.** Gris claro afuera (`--shell`) y blanco adentro (`--bg`). El panel tiene 8 px de margen y 16 px de radio.
2. **Negro para actuar y violeta para señalar.** El botón principal es negro. El violeta marca el foco, la selección, la pestaña activa y el avance.
3. **El color vive en píldoras y etiquetas pastel.** Nunca va en fondos grandes, y no se usan degradados.
4. **Bordes finos y sombras casi nulas.** La sombra solo aparece en el hover o en lo que flota (hojas y menús).
5. **Aire generoso.** Las tarjetas llevan 16–18 px de relleno y las filas de tabla miden 48 px.

---

## 2. Tipografía

- **Fuente:** Geist (Google Fonts), con Inter como respaldo. Usa números tabulares.
- **Pesos:** 400, 500 y 600.

| Uso | Tamaño | Peso | Color |
|---|---|---|---|
| Título de Inicio (`.home2-q`) | 28–34 px, −0.04em | 600 | Texto |
| Título de página (`.q`) | 24–30 px, −0.03em | 600 | Texto |
| Título de sección (`.fin-h2`) | 22 px | 600 | Texto |
| Título de tarjeta | 15–17 px | 600 | Texto |
| Texto normal | 14–14.5 px | 400 | Texto |
| Rótulo superior (`.eyebrow`, `.tool-k`) | 12–12.5 px, MAYÚSCULAS, +0.06em | 500 | Gris claro |
| Rótulo de campo y encabezado de tabla | 12.5–13 px | 500 | Gris |

**Orden de los textos:** rótulo en mayúsculas gris, luego el título negro y luego la descripción gris.

---

## 3. Color

### Neutros

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--shell` | `#F3F3F2` | `#08080A` | Marco exterior y barra lateral |
| `--bg` | `#FFFFFF` | `#121215` | Panel de trabajo |
| `--paper` | `#FFFFFF` | `#16161A` | Tarjetas, tablas y hojas |
| `--subtle` | `#FAFAF9` | `#1A1A1E` | Encabezado de tabla, hover y pies |
| `--track` | `#F2F2F1` | `#202025` | Rieles de controles segmentados y buscadores |
| `--ink` | `#111113` | `#EDEDEF` | Texto principal |
| `--ink-2` | `#6A6A70` | `#A0A0A8` | Texto secundario |
| `--ink-3` | `#A3A3A8` | `#6C6C74` | Metadatos e íconos |
| `--line` / `--line-2` | `#ECECEA` / `#E1E1DE` | `#24242A` / `#303037` | Bordes |

### Acento

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--primary` | `#151517` (negro) | `#EDEDEF` (claro) | Botón principal, día elegido del calendario y avisos |
| `--brand` | `#7357F6` (violeta) | `#9C87FF` | Foco, casillas, pestaña activa, ítem activo de la barra y progreso |
| `--brand-soft` | `#F0ECFF` | `#211B3D` | Halo de foco, filas elegidas y avatares de iniciales |

### Paleta pastel
Se mantiene la paleta de siete colores (`--p-violeta`, `--p-verde`, `--p-azul`, `--p-naranja`, `--p-turquesa`, `--p-amarillo` y `--p-rosa`). Cada uno tiene un texto saturado, un fondo pastel (`-bg`) y un borde (`-bd`). Se usa en estados, etiquetas, botones de color y la jerarquía de valor del cliente (`.val-chip`, con los rangos definidos en `RANGOS` de `finanzas.js`).

---

## 4. Medidas

| Elemento | Valor |
|---|---|
| Alto de botones y campos | **34 px** (`--h-ctl`) |
| Radio de tarjetas y tablas | **14 px** (`--r-card`) |
| Radio del panel de trabajo | 16 px |
| Radio de hojas | 18 px |
| Radio de botones y campos | **10 px** |
| Estados y pasos | Píldora (999 px) |
| Etiquetas pastel | 6 px |
| Barra lateral | 240 px |
| Margen del marco | 8 px (`--gap-frame`) |
| Filas de tabla | 48 px |

**Sombras:** `--shadow-sm` es casi invisible (tarjetas), `--shadow-md` es para el hover y `--shadow-lg` para hojas y menús.

---

## 5. Componentes

### Botones (`.btn`)
| Variante | Aspecto | Cuándo |
|---|---|---|
| `.btn` | Blanco con borde suave | Acciones normales |
| `.btn.primary` | **Negro** con texto blanco | Una sola acción principal por vista |
| `.btn.tint` + color | Fondo pastel, sin borde, texto de color | Acciones de módulo (Registrar pago, gasto o nómina) |
| `.btn.ghost` | Sin fondo | Acciones secundarias |

### Barra superior (`.topbar`)
Es una barra de **migas de pan** dentro del panel: «Inicio / Nombre de la herramienta», y a la derecha el dato de contexto en gris (cliente, correo o número), separado por una línea vertical. Lleva 56 px de alto y una línea inferior.

### Pestañas (`.fin-tabs`)
Llevan texto con un ícono y **subrayado violeta de 2 px** sobre la línea inferior de la barra. Las inactivas van en gris, sin fondo. Los contadores van en una píldora gris.

### Filtros y vistas (`.seg`, interruptor de tema)
Van en un **riel gris** (`--track`) de radio 12 px. La opción activa es una píldora blanca con sombra suave.

### Pasos del asistente (`.step-pill`)
Son píldoras blancas con un número en un círculo. El paso activo lleva borde negro y los terminados un círculo negro con check.

### Estados (`.fin-st`)
Son **píldoras pastel** con un punto de color: verde para Pagado, amarillo para En proceso y rosa para Pendiente. Si el estado se puede cambiar, se usa la misma píldora como desplegable (`.st-sel`).

### Etiquetas (`.fin-chip`, `.chip`, `.val-chip`)
Miden 24 px, con radio de 6 px, fondo pastel y texto saturado.

### Tablas (`.fin-table`)
- Van en un contenedor blanco con borde de 1 px y radio de 14 px.
- El encabezado tiene fondo `--subtle`, texto gris de 12.5 px e ícono gris.
- Las filas miden 48 px, sin líneas verticales; solo llevan separadores horizontales.
- La casilla marcada es violeta y la fila elegida va en `--brand-soft`.

### Tarjetas de dato (`.fin-tile`, `.fin-hero`, `.gui-stat`)
Llevan el rótulo gris arriba y la cifra grande en peso 600 con interletrado negativo.

### Tarjetas de herramienta (Inicio)
Tienen un ícono 3D en un cuadro gris de 42 px, un rótulo en mayúsculas, un título y una descripción. El pie va separado por una línea, con un texto gris a la izquierda y el enlace «Acción ›» a la derecha.

### Hojas, menús y avisos
- **Hojas:** radio de 18 px, sombra grande, pie en `--subtle` y fondo detrás oscurecido con un desenfoque leve.
- **Menús y calendario:** tarjeta de 12 px de radio con opciones de 32 px. El día elegido va en negro.
- **Avisos (toast):** fondo negro con texto blanco y radio de 12 px.

### Barra lateral (`sidebar.js`)
- Mide 240 px, va sobre el gris del marco y no lleva línea divisoria.
- Arriba va el **selector de espacio**: logo de 34 px en un cuadro blanco, «Brandgo» y debajo «Documentos del equipo».
- Los ítems miden 36 px y van en gris. **El activo** es una tarjeta blanca con sombra, con ícono violeta y una barrita violeta de 3 px en el borde izquierdo.
- Abajo van el interruptor de tema y la **tarjeta de cuenta**, blanca, con las iniciales en un círculo violeta suave y el correo.
- **Clientes** es una pestaña de Finanzas (`clientes.js`, que Finanzas dibuja con `BGClientes.view`). `clientes.html` y `/crm` solo redirigen a `finanzas.html?tab=clientes`.
  - Tiene dos vistas, **tablero** (kanban) y lista. En el tablero, la tarjeta se arrastra de columna para cambiar de etapa: con el mouse al moverla y con el dedo al dejarla presionada.
  - Cada tarjeta muestra los servicios cotizados como etiquetas y tiene un botón de notas que las abre dentro de la tarjeta para leerlas o agregar una.
  - Las etapas son prospecto → propuesta → por cerrar → cerrado (activo), más pausado y perdido.
  - Mientras está en el embudo, «valor» es el valor aproximado. «Generar cuenta de cobro» lleva a Cuentas de cobro con los servicios elegidos.

### Formularios (orden de la referencia)
Cada campo sigue el mismo orden: **rótulo arriba** (14 px, tinta, «opcional» en gris), luego el control de 40 px con radio 10 y borde fino, y una **ayuda gris** corta debajo (`.fhelp`). Nunca va el rótulo a la izquierda.
- **Elección única de hasta 4 opciones:** control segmentado (riel gris, la elegida en blanco).
- **Elección única de 5 o más:** etiquetas.
- **Selección múltiple:** etiquetas dentro de un campo (`.fsel-tags`), con «+ opción» y ✕.
- **Prefijo y sufijo:** van dentro del mismo campo (`$ … COP`).
- **Secciones:** título de 15 px con una línea arriba.

Los estilos están en el bloque «FORMULARIOS» al final de `movil.css`.

### Controles propios
No se usan los `<select>`, casillas, calendarios ni `confirm()` del navegador. En la web están en `controles.js` y en el CRM en `crm/src/components/controls.tsx`.

### Íconos
Son de línea, de 15–18 px y trazo 1.6, en gris. Toman violeta cuando están activos y el color de su botón dentro de un botón de color.

### Gráficas (`graficas.js` + `graficas.css`)
Hay dos componentes de Bencho (MIT · bencho.dev/licence), pasados a JS sin React:
- **`stackedBars`** se usa en *Finanzas → Resumen → Ingresos por mes*.
  - Hay una barra por mes, apilada por categoría de ingreso, y bajo la línea van las salidas.
  - Al pasar el dedo o el mouse aparecen un anillo y un tooltip que siguen a la barra.
  - Con el mouse, un clic abre ese mes.
- **`contextMeter`** (estilo barra) se usa en *Ingresos por categoría*.
  - La ventana es la meta del mes; si no hay meta, es lo facturado.
  - «Ver recibido» encoge cada categoría a lo que ya se cobró.

Los colores salen de las categorías de Finanzas (`--p-*`) y las salidas usan `--danger`. Los tokens de Bencho se traducen a los del proyecto en la raíz de cada componente.

---

## 6. Movimiento
- Las transiciones duran 150–200 ms con `cubic-bezier(.2,.8,.2,1)`.
- En el hover sube un poco la sombra o se aclara el fondo. La flecha «›» de las tarjetas se mueve 3 px.
- Se respeta `prefers-reduced-motion`.
- Solo se animan `opacity` y `transform`. Nada de `filter: blur` en entradas de tarjetas, ni `width`/`height`/`bottom` (recalculan la página en cada cuadro y la animación se traba). Las barras crecen con `scaleX`/`scaleY` y lo que se arrastra se mueve con `translate3d`.

## 7. Celular (versión app)
Por debajo de 900 px el marco desaparece y la barra lateral es un cajón. **Por debajo de 700 px manda `movil.css`**, que se carga después de `diseno.css` en las cinco páginas y convierte la web en una app.

- **Fondo y tarjetas:** fondo gris claro (`#F4F5F7`) con un leve degradado menta, azul y lavanda arriba (`--m-tint`). Las tarjetas son blancas, sin borde, con radio de 20 px (`--r-m`) y sombra suave (`--m-shadow`).
- **Barra superior:** transparente y desenfocada. A la izquierda va un botón redondo blanco con «‹» que vuelve al Inicio, y luego el título con el dato de contexto debajo. A la derecha van los botones en píldora blanca y el botón redondo del menú.
- **Navegación inferior (`.mnav`, en `sidebar.js`):** una píldora blanca flotante con Inicio, Cotizar, Cobros, Finanzas y Guiones (el activo va en violeta suave), más un botón negro redondo de 62 px que abre el menú completo. Se oculta en las páginas que tienen su propia barra inferior (el asistente y Finanzas).
- **Asistentes (cotización y cuenta de cobro):** los pasos se deslizan en horizontal y el activo es una píldora negra. Abajo flota una píldora con «‹» redondo, «Paso X de Y» y «Siguiente →» en negro.
- **Inicio:** las herramientas son mosaicos pastel en dos columnas (el color sale de `--c` y `--c-bg`); el CRM ocupa todo el ancho.
- **Finanzas:** los tres accesos rápidos son mosaicos pastel. Las pestañas van en una barra flotante inferior. Cada fila de tabla es una tarjeta, con sus acciones en una sola fila de píldoras grises que se desliza y el «✕» redondo al final. Las hojas suben desde abajo con una agarradera.
- **Controles:** los campos miden 46 px y los botones 44 px; el principal es una píldora negra. Los filtros, categorías y leyendas se deslizan en una sola línea.
- Los campos llevan texto de 16 px para que iOS no haga zoom.

## 8. Lista de revisión para algo nuevo
- [ ] ¿Usa los tokens de `diseno.css` y ningún color suelto?
- [ ] ¿Hay un solo botón negro principal por vista?
- [ ] ¿Tarjetas de 14 px, controles de 10 px y estados en píldora?
- [ ] ¿El violeta solo marca foco, selección o avance?
- [ ] ¿Textos en el orden rótulo en mayúsculas → título → descripción?
- [ ] ¿Se ve bien en claro, en oscuro y en el celular?
- [ ] ¿Los PDF siguen con su línea gráfica original?
