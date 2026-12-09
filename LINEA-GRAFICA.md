# Línea gráfica de la web de Brandgo · v2

Guía de diseño de las herramientas internas (Brandgo Documentos). Desde el **9 de diciembre de 2026** toda la web sigue la **línea gráfica v2** (la de «Holgura»), adaptada a Brandgo. Todo lo nuevo que se construya debe seguir estos parámetros.

> **Qué no cambia:** el logo, los avatares del equipo, los íconos 3D de las herramientas, la marca BRANDGO™ y el sello «Creatividad Sin Permiso». Los **PDF** (cotización 16:9 y cuenta de cobro) conservan su propia línea gráfica: Plus Jakarta Sans, fondo de puntos y tarjetas pastel. `.slide` y `.page` redeclaran sus colores y ninguna regla de `holgura.css` entra en ellos.

---

## 0. Dónde vive

| Archivo | Qué es |
|---|---|
| `holgura.css` | **La línea gráfica v2.** Va sin capa y se carga la última en las cinco páginas. Manda sobre todo lo demás. |
| `styles.css`, `diseno.css`, `graficas.css`, `movil.css` | Lo anterior: maquetación, PDF y componentes. Viven dentro de `@layer viejo { … }`, así que **no pelean** con `holgura.css` por especificidad. |
| `sidebar.js` | Barra lateral, barra de pestañas móvil y hoja «Crear». |

Reglas de trabajo:
- **Nada de colores sueltos.** Ni hex ni `oklch()` en el JS o en estilos en línea: solo tokens (`var(--blue)`, `var(--p-verde)`…). Las únicas excepciones son los PDF.
- Lo nuevo se escribe en `holgura.css`. Si un `!important` de la capa vieja estorba, se le quita allá (un `!important` dentro de una capa le gana a uno sin capa).
- Los tintes se mezclan **`in oklab`**, nunca `in oklch`: con el blanco, `oklch` gira el tono hacia el rosa.
- Las reglas sobre etiquetas sueltas (`h1`, `a`…) excluyen los PDF con `:not(.slide *, .page *)`.

---

## 1. Principios

| Principio | En la práctica |
|---|---|
| **Lienzo neutro** | Blanco, grises fríos casi imperceptibles y líneas de 1 px. La interfaz se retira; los datos mandan. |
| **Color con significado** | Estados, categorías y gráficas. Nunca como decoración. |
| **Luz donde importa** | Un botón con brillo por vista y como máximo dos superficies destacadas (carpeta, aurora o malla). |
| **Densidad cómoda** | Filas de 44 px, texto base de 14 px y tablas de 13,5 px. |
| **Móvil de primera** | Barra de pestañas blanca, hojas desde abajo y objetivos de 44 px. |

---

## 2. Tipografía · Inter

Inter variable con eje óptico (`opsz`), desde Google Fonts, con `font-feature-settings: "cv11", "ss01", "ss03"` y `letter-spacing: -0.006em`.

| Nivel | Tamaño / interlínea | Peso | Uso |
|---|---|---|---|
| Display | 36 / 40 | 600 | — |
| H1 | 24 / 30 | 600 | Título de página (`.q`, `.fin-title`). En el celular: 28 / 34 · 700 |
| H2 | 18 / 24 | 600 | Sección (`.fin-h2`), título de hoja |
| H3 | 15 / 20 | 600 | Título de tarjeta |
| Cuerpo | 14 / 20 | 400 | Texto base |
| Small | 13 / 18 | 400–500 | Tablas, barra lateral, metadatos |
| Caption | 12 / 16 | 500 | Rótulos (`.eyebrow`), encabezados de tabla, ayudas |

- Pesos 400, 500 y 600; el 700 solo en títulos grandes del celular, la cifra de la carpeta y el título de la aurora.
- Cifras con `tabular-nums`. **Nada de mayúsculas sostenidas** (los rótulos ya no van en mayúsculas).
- Campos en el celular: 16 px como mínimo.

---

## 3. Color

### 3.1 Neutros
`--background`, `--foreground`, `--card`, `--popover`, `--muted`, `--muted-foreground`, `--subtle-foreground`, `--accent`, `--border`, `--border-strong`, `--input`, `--ring`, `--sidebar`, `--sidebar-accent`. Grises fríos (tono 265). Los valores claros y oscuros están al inicio de `holgura.css`.

### 3.2 Matices
Cada matiz tiene un **sólido** (`--x`: puntos, gráficas, rellenos) y una **tinta** (`--x-ink`: texto sobre su tinte). El tinte es el sólido al 11 % (13 % en oscuro, `--tint`); en oscuro los chips llevan además un borde tintado (`--edge`).

| Matiz | Significado en Brandgo |
|---|---|
| `blue` | Marca, foco, selección, acción principal, lo actual en gráficas |
| `green` | Pagado, ingresos, metas |
| `yellow` | Pendiente |
| `orange` | En proceso (pago parcial) |
| `red` | Problema real: vencido, excedido, borrar |
| `purple`, `pink`, `teal` | Solo categorías |
| `gray` | Neutro, gastos, cancelado |

### 3.3 Puente con el código viejo
Los nombres de antes siguen existiendo y apuntan a la paleta nueva: `--ink → --foreground`, `--paper → --card`, `--line → --border`, `--brand → --blue`, etc. La paleta de categorías (`--p-rosa`, `--p-verde`…, la que usan `PALETTES` y `pv()`) queda así: `--p-x` = tinta, `--p-x-bg` = tinte, `--p-x-bd` = tinte fuerte y **`--p-x-solid` = sólido** (úsalo en gráficas y puntos).

---

## 4. Luz: brillo, iris, tinta y superficies destacadas

| Familia | Clase | Dónde |
|---|---|---|
| **Brillo** | `.btn.primary` (azul) · `.btn.success` (verde) · `.btn.primary.danger` (rojo) | La acción principal de cada vista; el «+» de la barra móvil |
| **Iris** | `.gui-ia`, `.iris` | Solo lo que habla con Claude (etiquetar guiones) |
| **Tinta** | `.ink`, `.btn.ink`; el botón «Entrar» del login | Acción fuerte neutra; la burbuja del Inicio |
| **Malla** | `.mesh` | Portada del Inicio y pantallas de login |
| **Aurora** | `.aurora` + `.hl` | «Así va diciembre» en Finanzas → Resumen: el mes contado en una frase con las cifras resaltadas |
| **Carpeta** | `.folder` (`.h-green` para metas) | Disponible, hoy sin uso: el saldo del mes va en una tarjeta normal por decisión del equipo |

- **Un** botón con brillo por vista; **dos** superficies destacadas como máximo.
- Carpeta azul = pagos u obligaciones; verde = metas. Nada de carpetas de otros colores.
- El brillo no cambia en oscuro; la tinta se invierte (píldora blanca).

---

## 5. Superficies, radios y sombras

| Elemento | Radio | Borde | Sombra |
|---|---|---|---|
| Botón | píldora (los de icono, círculo) | según variante | según variante |
| Campo | 8 px (12 px en el celular) | anillo de 1 px `--input` | `--shadow-xs` |
| Tarjeta | 12 px (16 px en el celular) | anillo de 1 px `--border` | `--shadow-xs` |
| Menú y popover | 10 px | anillo `--border` | `--shadow-lg` |
| Hoja (escritorio) | 16 px | anillo `--border` | `--shadow-lg` |
| Hoja (celular) | 28 px arriba, agarre de 38×5 | — | `--shadow-lg` |
| Inset de la app | 12 px | anillo `--border` | — |
| Carpeta / aurora / malla | `6 22 22 22` / 24 / 20 px | — | `--shadow-md` |

Bordes siempre de 1 px (como anillo, `box-shadow: 0 0 0 1px`). El borde separa y la sombra solo insinúa.

---

## 6. Componentes

### Escritorio: barra lateral + inset
- La barra lateral (240 px) va sobre `--sidebar` y copia la de la guía:
  - Arriba, el espacio: logo de 28 px (radio 8), «Brandgo» / «Documentos del equipo» y el ícono ⇕. Lleva al Inicio.
  - Ítems de 30 px en 14/500 gris: Inicio y las cuatro herramientas. **El activo** es una tarjeta blanca con anillo y el ícono azul. El candado de Finanzas va a la derecha, donde la guía pone el conteo.
  - Sección «Finanzas» (como «Cuentas» en la guía): Meses, Resumen, Pagos, Gastos, Nómina y Clientes con un punto de color y el número de registros a la derecha. Cambian de pestaña sin recargar (`window.BGFinTab`) y Finanzas marca la abierta con `BGBarra.marca()`.
  - Abajo, con línea encima, la cuenta: avatar con iniciales, «Tu cuenta» y el correo, y el botón ··· que abre Apariencia y Cerrar sesión.
  - El botón para mostrar u ocultar la barra vive siempre en la cabecera, a la izquierda de las migas.
- El contenido vive en un **inset** blanco de radio 12 a 8 px del borde (`body::after` dibuja el marco).
- La cabecera mide 48 px, con línea inferior: migas «Inicio / Herramienta», el dato de contexto en gris y los botones secundarios pequeños a la derecha.

### Tarjetas (`.block` y las demás de la §6)
- Todas iguales: radio 12, anillo de 1 px `--border`, `--shadow-xs` y relleno 14 / 16 / 16.
- Título H3 (15/600) arriba; si la tarjeta tiene cabecera propia (`.block-h`), la línea va de borde a borde.
- **Nunca una tarjeta dentro de otra.** Lo de adentro es un panel gris (`--muted` + anillo interior, radio 10), como «Estado de los cobros» o los entregables, o filas de 44 px separadas por una línea, como «Quién falta por pagar».

### Botones (`.btn`)
| Variante | Aspecto |
|---|---|
| `.btn` | Secundario: blanco con anillo `--border-strong` |
| `.btn.primary` | Brillo azul. **Uno por vista** |
| `.btn.ghost` | Sin fondo, gris |
| `.btn.tint` | Secundario con el ícono en el color del módulo (Registrar pago, gasto, nómina) |
| `.btn.danger` | Texto rojo |
| `.icon-btn` | Círculo secundario |

Tamaños: `.small` 28 px · normal 32 px · `.huge` 40 px (48 px en el celular).

La base de `.btn` está escrita con `:where()`: cualquier variante le gana.

### Estados (`.fin-st`)
Píldora de 22 px con punto, tinte del matiz y texto en tinta. Pagado → verde · En proceso → naranja · Pendiente → amarillo. Los puntos de `controles.js` usan el mismo mapa.

### Etiquetas (`.fin-chip`, `.chip`, `.val-chip`, `.cli-ktag`, `.fsel-tag`)
24 px, radio 7, con el tinte del matiz y el texto en tinta; en oscuro llevan un borde tintado.

### Contador (`.cnt`)
Píldora neutra con el número dentro de una burbuja tintada. Nunca un relleno sólido. En las pestañas de Finanzas el contador es la burbuja azul.

### Tarjetas de dato (KPI, `.fin-tile`)
Llevan una baldosa duotono de 22 px con el ícono, el rótulo de 13 px en gris, la cifra de 22/600 y la variación en verde o rojo. Matices: Facturado verde, Recibido azul, Por cobrar amarillo, Nómina violeta y Gastos gris.

### Tablas (`.fin-table`)
- El encabezado mide 34 px, con fondo `--muted` y texto de 12/500 en gris.
- Las filas miden 44 px; el hover es `--muted` al 60 % y la fila elegida va en azul al 6 %.
- El pie lleva fondo `--muted` y peso 500.
- En el celular, cada fila es una tarjeta de 16 px.

### Formularios
- **Rótulo arriba** (13/500), luego el campo y una ayuda gris debajo (`.fhelp`, 12 px).
- El foco es un anillo azul con un halo del 18 %.
- Elección única de hasta 4 opciones: control segmentado. De 5 o más: etiquetas de categoría.
- La selección múltiple va en `.fsel-tags`. El prefijo y el sufijo van dentro del campo (`$ … COP`).

### Control segmentado (`.seg`, pestañas de Finanzas, interruptor de tema)
Pista `--muted` con anillo y radio 10; la opción elegida es blanca, con anillo y `--shadow-sm`.

### Casilla (`.fin-check`)
16 px, radio 5; marcada, lleva un degradado azul sutil.

### Menús, hojas y avisos
- **Menús:** radio 10 y opciones de 32 px; el hover va en `--accent`.
- **Hojas:** radio 16, con un pie con línea superior y la acción principal con brillo.
- **Avisos (`.toast`):** vidrio con radio 12. Abajo a la derecha en el computador y arriba al centro en el celular.

### Vacíos (`.fin-empty`, `.gui-empty`, `.cli-empty`)
Llevan una baldosa azul de 40 px, un título H3, una frase y un solo botón.

### Inicio
- **Portada** sobre malla: fecha, equipo, la pregunta «¿Qué necesitas hoy?» como burbuja de tinta con cursor, y la ayuda.
- Las herramientas son **tarjetas neutras**, con los íconos 3D en baldosas grises. Solo «Empezar cotización» lleva brillo.

### Finanzas → Resumen
Arriba van la tarjeta normal «Saldo neto del mes» (`.sal-card`: cifra grande, facturado y salidas, barra de la meta) y la **aurora** «Así va {mes}», cuyo texto arma `auroraMes()` con los datos. Debajo siguen los KPI y las gráficas.

### Clientes (tablero)
- Las columnas son grises con anillo; el punto de color de la etapa está en el título.
- Las tarjetas son blancas, de radio 10.
- Al arrastrar sobre una columna aparece un anillo azul.

### Gráficas (`graficas.js` + `graficas.css`)
Las barras apiladas usan los sólidos de cada categoría y rojo solo para lo que sale. El medidor de categorías usa `--p-x-solid`. El tooltip es un popover.

### Login
La tarjeta va sobre malla y el botón «Entrar» es de **tinta**.

---

## 7. Celular (≤ 700 px)

- **Barra de pestañas blanca** (`.mnav`, en `sidebar.js`):
  - Flota a 12 px de los bordes, mide 66 px y es una píldora de vidrio blanco.
  - Lleva **solo íconos** de 24 px: Inicio · Cotizar · **+** · Cobros · Finanzas.
  - La activa va en `--foreground` con un punto azul de 4 px.
  - Guiones vive en el menú (botón de la cabecera) y en «Crear».
- **«+»**:
  - Es una píldora de 54×46 con brillo azul que abre la hoja **Crear**: cotización, cuenta de cobro, pago, gasto, cliente y guion.
  - Cada página puede atender una opción sin recargar con `window.BGCrear = { pago, gasto, cliente… }`; si no, la opción lleva a `finanzas.html?nuevo=…`.
- **Finanzas:** las pestañas son la barra blanca, también con el «+» en el centro.
- **Asistentes:** abajo flota una píldora de vidrio con «‹», «Paso X de Y» y «Siguiente» con brillo.
- **Cabecera:** botón atrás de 36 px y radio 12, título de 17/600 con el contexto debajo, y acciones de 36 px.
- **Hojas** desde abajo, con radio 28 y agarre. El botón principal mide 48 px.
- Los objetivos táctiles miden 44 px y los campos 48 px, con texto de 16 px.

---

## 8. Movimiento

- Las transiciones duran 150 ms con `cubic-bezier(0.22, 1, 0.36, 1)`. **Nunca `transition: all`.**
- Al pulsar un botón: `translateY(.5px) scale(.985)`.
- Solo se animan `opacity` y `transform`: nada de `filter: blur` en entradas ni de `width`/`height`. Las barras crecen con `scaleX`/`scaleY` y lo que se arrastra se mueve con `translate3d`.
- Se respetan `prefers-reduced-motion` y `prefers-reduced-transparency` (el vidrio pasa a tarjeta).

---

## 9. Lista de revisión para algo nuevo

- [ ] ¿Usa los tokens y ningún color suelto?
- [ ] ¿Un solo botón con brillo y como máximo dos superficies destacadas?
- [ ] ¿Botones en píldora, tarjetas de 12 px con anillo y estados en píldora con punto?
- [ ] ¿Los gastos normales sin rojo y los ingresos en verde?
- [ ] ¿Cifras con `tabular-nums`?
- [ ] ¿Se ve bien en claro, en oscuro y a 375 px, sin desbordes horizontales?
- [ ] ¿Los PDF siguen con su línea gráfica?

---

## Decisiones (casos que la guía v2 no cubría)

- **Nombre:** la guía habla de «Holgura»; aquí la marca sigue siendo Brandgo. El **iris** («habla con Holgura») se usa para lo único que habla con una IA: «Etiquetar con Claude» en Guiones.
- **Turquesa:** la paleta de categorías de Brandgo tiene un séptimo color que la guía no trae. Se creó `--teal` / `--teal-ink` con el mismo cálculo que los otros matices.
- **«En proceso»:** es un pago parcial, así que se le asignó el naranja («Parcial» en la guía). «Pendiente» pasó de rosa a amarillo.
- **Módulos de color** (Registrar pago, gasto, nómina): la guía no tiene botones de color. Son secundarios con el ícono en una baldosa duotono del matiz.
- **Barra móvil:** la guía pide 5 posiciones. Quedaron Inicio · Cotizar · + · Cobros · Finanzas, y Guiones se movió al menú y a «Crear» (como «Historial» en la guía).
- **Saldo del mes en Resumen:** primero fue una carpeta azul; el 9 de diciembre se pidió dejarla como tarjeta normal.
- **Pasos del asistente:** el paso activo es una píldora con tinte azul y el número en el degradado azul; los terminados llevan el número en verde.
- **PDF:** conservan la línea gráfica anterior (Plus Jakarta Sans y tarjetas pastel). Si se quiere llevarlos también a la v2, es un cambio aparte.
