# Deck / 32

Tracker de Commander para un pod: **32 decks por integrante**, uno por cada identidad de color. Interfaz oscura en grafito, tipografía sans serif, ilustraciones de comandantes y transiciones de progreso.

## Usarlo en tu computadora

Requiere Node.js 22.13 o posterior.

```sh
npm install
npm run dev
```

Abrí **http://localhost:3000**. La portada es un pod de ejemplo, claramente identificado, que podés probar sin afectar datos reales. Elegí **Crear pod**, cargá los nombres y guardá el link que aparece. El pod nuevo empieza vacío.

En local los pods se guardan en `.data/`, en el servidor. No son solamente datos del navegador. No borres esa carpeta si querés conservarlos. La carpeta está excluida de Git y del archivo de entrega.

## Publicarlo en Vercel

1. Subí esta carpeta a un repositorio de GitHub. No incluyas `.env.local`, `.data`, `node_modules` ni `.next`.
2. En Vercel, elegí **Add New → Project**, importá el repositorio y seleccioná esta carpeta como raíz si la pusiste dentro de otro proyecto. Vercel reconoce Next.js; los comandos normales son `npm run build` y `npm install`.
3. En el proyecto de Vercel, abrí **Storage → Create Database → Upstash Redis** y conectá la base al proyecto. También podés conectar una base existente.
4. Verificá estas variables de entorno en Production y en cualquier entorno Preview que quieras probar:

   ```text
   UPSTASH_REDIS_REST_URL
   UPSTASH_REDIS_REST_TOKEN
   ```

   La aplicación también acepta `KV_REST_API_URL` y `KV_REST_API_TOKEN`, que pueden aparecer al instalar la integración. Nunca las nombres con el prefijo `NEXT_PUBLIC_`.

5. Desplegá de nuevo después de conectar la base. Entrá a la URL de Vercel, creá el pod y compartí su link con el grupo.

**Vercel necesita la base conectada para crear y guardar pods.** No usamos el disco temporal de sus funciones para el progreso. Si falta la conexión, la portada de ejemplo sigue funcionando y la app muestra qué falta configurar al intentar crear un pod.

Guías oficiales: [Storage de Vercel](https://vercel.com/docs/marketplace-storage), [Upstash en Vercel](https://vercel.com/marketplace/upstash).

## Qué incluye

- Las 32 combinaciones completas: 1 + 5 + 10 + 10 + 5 + 1.
- Hasta 16 integrantes por pod. Cada uno tiene su colección de 32.
- Un deck por jugador e identidad; distintos jugadores pueden repetir identidad.
- Alta, edición y eliminación de decks, comandante, nombre, notas y link a Moxfield.
- Búsqueda opcional de ilustraciones en Scryfall, con crédito al artista. Se pueden cargar nombres manualmente, incluso partners, sin depender de la búsqueda.
- Selector de artes del comandante: miniaturas por ilustración, edición y artista, incluidas las caras de cartas dobles. Desde **Cambiar arte** también se puede actualizar un deck existente; la elección se conserva al guardar.
- Estados **Completado** y **En proyecto**. Solo el primero suma al desafío.
- Contadores, porcentaje y barra de progreso; tabla comparativa del pod.
- Filtros por cantidad de colores y estado; búsqueda de identidad, comandante o deck.
- Sugerencia aleatoria de una identidad pendiente.
- Invitación por link, sin crear cuentas. Cualquiera que reciba ese link puede ver y editar el pod.
- Guardado compartido con actualizaciones cada 15 segundos y al volver a la ventana. Las ediciones simultáneas de distintos decks no se pisan.
- Exportación del pod a JSON desde **Editar pod → Exportar datos**. Es una copia de los datos; esta versión no incluye importador.
- Diseño responsive, diálogos con teclado, foco visible y respeto de movimiento reducido.
- Tipografías alojadas en la propia app; no requiere Google Fonts ni servicios de analítica.

La búsqueda de Scryfall ayuda a elegir la ilustración; la identidad se selecciona manualmente para admitir partners y casos especiales. La app avisa si una carta elegida tiene otra identidad. No importa automáticamente el contenido de Moxfield: guarda y abre el link que cargaste.

## Comandos

```sh
npm test             # combinaciones, progreso, duplicados y validación
npm run typecheck    # TypeScript
npm run build        # compilación de producción
npm start            # ejecutar la compilación
```

## Estructura

- `app/`: páginas y API de Next.js.
- `components/`: colección, formularios, maná y marca del desafío.
- `lib/model.ts`: reglas del desafío y validación.
- `lib/store.ts`: almacenamiento local o Redis, tokens de invitación aleatorios y escritura atómica.
- `public/art/`: ilustraciones del pod de ejemplo.
- `lib/art-credits.json`: fuentes y autores de esas ilustraciones.

Los tokens del pod tienen 192 bits aleatorios y se guardan como hash en la base. Los enlaces externos reciben una política `no-referrer`. Las credenciales de Redis quedan en el servidor. Guardá el link del pod: no hay recuperación por correo ni administrador con permisos distintos en esta versión.

## Créditos

Proyecto independiente, sin afiliación con Wizards of the Coast, Moxfield o Scryfall. Magic: The Gathering y sus ilustraciones pertenecen a sus respectivos titulares. Los créditos del arte están en cada deck y en `lib/art-credits.json`. Tipografías: DM Sans, distribuidas por Fontsource con sus licencias. Iconos de interfaz: Lucide. Los símbolos decorativos de maná están dibujados en SVG para esta interfaz.
