# Memoria en Nochebuena

Torneo navideño de memoria para adultos pensado para proyectarse desde una sola laptop en la sala. Funciona 100 % en local, con audio y arte de respaldo integrados, guardado automático ante recargas accidentales y controles mínimos para el maestro de ceremonias (MC).

---

## Cómo lanzarlo esa misma noche

1. **Con el proyecto ya compilado (sin build ni internet):** abre la carpeta `dist/` usando un servidor estático local (por ejemplo `python3 -m http.server 8080` dentro de `dist/`) y visita `http://localhost:8080` en Chrome o Edge.
   > Nota: usar un servidor local en vez de doble clic (`file://`) asegura que las fotos y los MP3 de `media/` se carguen sin restricciones del navegador.
2. **En modo desarrollo:** ejecuta `npm install` y luego `npm run dev`.
3. Conecta la laptop al proyector, presiona **`F`** para pantalla completa y toca **Configurar torneo**.
4. Ajusta nombres (de **2 a 40 jugadores**), modo (**Puntos** o **Duelo 1 vs 1**), duración por turno (**30–45 s**) y premios reales del podio.

---

## Atajos de teclado (Maestro de Ceremonias)

| Tecla | Acción |
| --- | --- |
| `Espacio` / `Enter` | Empezar turno o avanzar a la siguiente pantalla |
| `P` | Pausar o reanudar el reloj durante el turno |
| `R` | Reiniciar el turno actual (si alguien tiró la copa o hubo ruido) |
| `M` | Silenciar o activar el audio |
| `F` | Activar o salir de pantalla completa |
| `Shift + H` | Abrir el **Panel del Maestro** (atajos, ajustes manuales ±50, saltar a marcador/podio y reinicio seguro) |

---

## Convención de carpetas (`public/media/` → `media/`)

La estructura refleja la **secuencia exacta del torneo**. Todos los archivos son **opcionales**: si un archivo existe, la app lo reproduce o muestra; si falta, degrada con gracia usando arte y sonidos navideños integrados (Web Audio API).

```text
media/
├── 00_inicio/
│   ├── portada.jpg            # Fondo de la pantalla de inicio
│   ├── emblema.jpg            # Emblema circular central
│   └── musica_intro.mp3       # Música suave mientras llega la familia
├── 01_configuracion/
│   └── musica_lobby.mp3       # Música al capturar nombres y premios
├── 02_rondas/
│   ├── r1_luces_del_pino/
│   ├── r2_el_arbol_numerado/
│   ├── r3_la_mesa_de_la_abuela/
│   ├── r4_que_falta_en_la_posada/
│   ├── r7_color_traidor/
│   ├── r8_caza_el_numero/
│   ├── r9_el_intruso_de_la_cena/
│   ├── r10_cuenta_la_posada/
│   └── r13_palabra_revuelta/  (cada una acepta intro.mp3 y fondo.jpg)
├── 03_jugadores/
│   ├── sofia.jpg              # Nombre en minúsculas, sin acentos ni espacios extra
│   ├── mateo.jpg              # Ej.: "Tía Lupita" → tia_lupita.jpg
│   └── tio_beto.jpg
├── 04_efectos/
│   ├── acierto.mp3
│   ├── error.mp3
│   ├── reloj_final.mp3        # Últimos 5 segundos
│   ├── fin_turno.mp3
│   └── redoble.mp3            # Previo a revelar el podio
├── 05_marcador/
│   └── musica_kahoot.mp3      # Tensión al mostrar la tabla acumulada
└── 06_podio/
    ├── fondo.jpg              # Fondo de la ceremonia de premiación
    ├── fanfarria.mp3          # Al coronar el 1.° lugar
    ├── premio_1.jpg
    ├── premio_2.jpg
    └── premio_3.jpg
```

---

## Recuperación ante recargas accidentales

Todo el estado (jugadores, rondas, llaves de duelo, puntuaciones y ajustes manuales) se guarda automáticamente en el navegador (`localStorage`). Si alguien refresca la página por error en pleno turno, el torneo regresa sano al aviso **«Pasa al frente»** pausado de forma segura para repetir ese turno sin perder ni un punto.
