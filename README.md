# ShipNow API — Pre-entrega Módulo 7: carga de archivos, documentos y comprobantes

API REST para una **plataforma de logística**, hecha con Node.js, Express y MongoDB. Tiene usuarios, productos, pedidos y entregas en una arquitectura por capas, configuración de entorno validada al arrancar, un módulo de mocking con Faker una **capa centralizada de manejo de errores** **logging profesional con Winston** **documentación interactiva con Swagger** en `/api/docs` una **suite de tests funcionales** (Mocha + Chai + Supertest) y **carga de documentos y comprobantes con Multer**.

## Tecnologías

- Node.js (ESM, `import`/`export`)
- Express
- MongoDB + Mongoose
- dotenv
- @faker-js/faker (datos simulados)
- Winston + winston-daily-rotate-file (logging con rotación de archivos)
- swagger-jsdoc + swagger-ui-express (documentación OpenAPI 3)
- Mocha + Chai + Supertest + mongodb-memory-server (tests funcionales)
- Multer (carga de archivos multipart/form-data)

## Cómo correrlo localmente

```bash
git clone <url-de-este-repo>
cd <carpeta-del-repo>
npm install
cp .env.example .env      # en Windows: copy .env.example .env
# completá los valores del .env
npm run dev               # o npm start
npm test                  # corre los tests (no necesita configurar ninguna base)
```

La API queda en `http://localhost:8080/api` (o en el puerto que pongas en `PORT`).

📘 **Documentación interactiva:** http://localhost:8080/api/docs

### Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor (entero positivo) |
| `NODE_ENV` | `development`, `production` o `test` |
| `MONGODB_URI` | Cadena de conexión a MongoDB |
| `LOG_LEVEL` | (Opcional) Nivel mínimo de log. Si no se define, depende de `NODE_ENV` |
| `LOG_DIR` | (Opcional) Carpeta de logs. Por defecto `logs` |
| `UPLOAD_DIR` | (Opcional) Carpeta de archivos subidos. Por defecto `uploads` |

Si falta alguna o tiene un valor inválido, **la app no arranca** y lo registra como `fatal`. Por ejemplo, sin `MONGODB_URI`:

```
2027-01-16 10:12:03 [fatal] Configuración inválida: Faltan variables de entorno obligatorias: MONGODB_URI. Copiá .env.example como .env y completá los valores.
```

`src/config/env.config.js` es el único archivo que lee `process.env`. El resto del proyecto importa la configuración ya validada desde `src/config/index.js`.

## Estructura

```
src/
├── app.js                  # configura Express y monta las rutas
├── server.js               # conecta a MongoDB y levanta el servidor
├── config/
│   ├── env.config.js       # dotenv + validación de variables (único acceso a process.env)
│   ├── db.config.js        # conexión a MongoDB
│   ├── logger.config.js    # logger centralizado de Winston (niveles, formatos, archivos, rotación)
│   ├── multer.config.js    # configuración centralizada de Multer (carpetas, nombres, tipos, tamaño, errores)
│   └── index.js            # punto de entrada de la configuración
├── constants/index.js      # roles, estados de producto/pedido/entrega, prioridades, límites de mocks
├── mocks/generators.js     # fábricas de datos simulados (faker)
├── docs/
│   ├── swagger.config.js   # configuración de Swagger/OpenAPI (info, servidor, tags)
│   ├── components.js       # schemas, parámetros y respuestas de error reutilizables
│   └── paths/              # documentación por módulo: users, products, orders, deliveries, mocks, logger
├── errors/
│   ├── dictionary.js       # diccionario: código → status HTTP + mensaje
│   ├── app.error.js        # AppError, la clase base
│   ├── domain.errors.js    # errores del dominio (UserNotFoundError, InvalidOrderStatusError, InvalidMockQuantityError...)
│   └── index.js
├── utils/
│   ├── constants.js        # reexporta las constantes
│   └── validators.js       # assertValidId, regex de email
├── models/                 # esquemas: product, user, order, delivery
├── repositories/           # único lugar que conoce Mongoose
├── services/               # lógica de negocio
├── controllers/            # única puerta de entrada HTTP (req/res)
├── routes/                 # solo conectan path → método del controller
└── middlewares/            # error.middleware.js (404 + errores) y http-logger.middleware.js (log de cada request)
tests/
├── setup.js                # hooks globales: base de datos de testing (conexión y borrado)
├── helpers.js              # cliente supertest, limpieza, datos de prueba y validadores de formato
├── users.test.js
├── orders.test.js
├── deliveries.test.js
├── mocks.test.js
├── files.test.js           # carga de documentos y comprobantes
└── system.test.js          # logger, Swagger, ruta inexistente, JSON inválido, health
```

Flujo de dependencias: **Route → Controller → Service → Repository → Model**. Ningún controller importa Mongoose.

## Constantes del dominio

```js
USER_ROLES      = { ADMIN, USER, COURIER }            // COURIER = repartidor
PRODUCT_STATUS  = { AVAILABLE, OUT_OF_STOCK }
ORDER_STATUS    = { PENDING, CONFIRMED, IN_TRANSIT, DELIVERED, CANCELLED }
ORDER_PRIORITY  = { LOW, NORMAL, HIGH, URGENT }
DELIVERY_STATUS = { ASSIGNED, PICKED_UP, IN_TRANSIT, DELIVERED, FAILED }
```

Los roles y estados se usan siempre desde estos objetos, nunca como strings sueltos.

## Endpoints

### Products — `/api/products`

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/products` | Lista productos con stock. Con `?includeOutOfStock=true` trae también los sin stock |
| GET | `/api/products/:pid` | Detalle de un producto |
| POST | `/api/products` | Crea un producto (`title`, `sku` y `price` obligatorios; `stock`, `description`, `weightKg` opcionales) |
| PUT | `/api/products/:pid` | Modifica un producto |
| DELETE | `/api/products/:pid` | Borrado lógico (deja de aparecer, pero queda en la base) |

```json
POST /api/products
{ "title": "Caja chica", "sku": "bx-01", "price": 1500, "stock": 10 }
```
```json
201 { "status": "success", "payload": { "_id": "...", "title": "Caja chica", "sku": "BX-01", "price": 1500, "stock": 10, "status": "AVAILABLE" } }
```

### Users — `/api/users`

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/users` | Lista usuarios activos. Filtro opcional `?role=ADMIN` o `?role=USER` |
| GET | `/api/users/:uid` | Detalle de un usuario |
| POST | `/api/users` | Crea un usuario (`first_name`, `last_name`, `email` obligatorios; `role` por defecto `USER`) |
| PUT | `/api/users/:uid` | Modifica un usuario |
| DELETE | `/api/users/:uid` | Desactiva el usuario (borrado lógico) |

### Orders — `/api/orders`

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/orders` | Lista pedidos. Filtros opcionales `?status=PENDING` y `?user=<id>` |
| GET | `/api/orders/:oid` | Detalle de un pedido |
| POST | `/api/orders` | Crea un pedido: `user`, `items` (`description`, `quantity`, `unitPrice`), `address` (`street`, `city`, `province`, `zipCode`) y `priority` opcional. El `total` lo calcula el servidor y el estado inicial es `PENDING` |
| PATCH | `/api/orders/:oid/status` | Cambia el estado: `{ "status": "CONFIRMED" }` |

Transiciones permitidas: `PENDING → CONFIRMED | CANCELLED`, `CONFIRMED → IN_TRANSIT | CANCELLED`, `IN_TRANSIT → DELIVERED`. `DELIVERED` y `CANCELLED` son finales.

### Deliveries — `/api/deliveries`

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/deliveries` | Lista entregas. Filtros opcionales `?status=ASSIGNED` y `?courier=<id>` |
| GET | `/api/deliveries/:did` | Detalle de una entrega |
| PATCH | `/api/deliveries/:did/status` | Cambia el estado: `{ "status": "PICKED_UP" }`. El pedido asociado acompaña (`PICKED_UP`/`IN_TRANSIT` → pedido `IN_TRANSIT`, `DELIVERED` → pedido `DELIVERED`) |

Transiciones permitidas: `ASSIGNED → PICKED_UP | FAILED`, `PICKED_UP → IN_TRANSIT | FAILED`, `IN_TRANSIT → DELIVERED | FAILED`.

## Carga de archivos (Multer)

ShipNow permite subir **documentos de usuarios** y **comprobantes de pedidos y entregas**. Los archivos se guardan en carpetas del servidor y en MongoDB **solo se registran sus metadatos**, asociados a la entidad correspondiente.

### Endpoints

| Método | Ruta | Campo del archivo | Otros campos | Qué hace |
|---|---|---|---|---|
| POST | `/api/users/:uid/documents` | `document` | `documentType` (obligatorio) | Sube un documento del usuario |
| GET | `/api/users/:uid/documents` | — | — | Lista los metadatos de los documentos del usuario |
| POST | `/api/orders/:oid/receipts` | `receipt` | — | Asocia un comprobante (factura, pago) al pedido |
| POST | `/api/deliveries/:did/receipts` | `receipt` | — | Asocia un comprobante de entrega (remito firmado, foto) |

Todos se envían como **`multipart/form-data`**. Están documentados en Swagger con el tag **Files**: se pueden probar desde `/api/docs` con el botón para elegir archivo.

### Tipos de documento de usuario

| `documentType` | Qué es | Carpeta | Quién |
|---|---|---|---|
| `IDENTIFICATION` | DNI / documento de identidad | `uploads/users/documents` | Cualquier usuario |
| `PROOF_OF_ADDRESS` | Comprobante de domicilio | `uploads/users/documents` | Cualquier usuario |
| `DRIVER_LICENSE` | Licencia de conducir | `uploads/users/licenses` | Solo repartidores (`COURIER`) |
| `VEHICLE_INSURANCE` | Seguro del vehículo | `uploads/users/licenses` | Solo repartidores (`COURIER`) |

### Estructura de carpetas

```
uploads/                      ← en .gitignore: nunca se sube al repo
├── users/
│   ├── documents/            ← identidad y domicilio
│   └── licenses/             ← licencias y seguros de repartidores
└── receipts/
    ├── orders/               ← comprobantes de pedidos
    └── deliveries/           ← comprobantes de entrega
```

Las carpetas se crean solas la primera vez que se sube algo.

### Configuración centralizada (`src/config/multer.config.js`)

Separada de los routers, define:

- **Dónde se guarda:** subcarpeta según el tipo (si `documentType` llega después del archivo en el form-data, el archivo se mueve a la carpeta correcta antes de registrarlo).
- **Cómo se nombra:** `<timestamp>-<16 caracteres aleatorios>.<ext>`. Nunca se usa el nombre que manda el cliente, así no se pisan archivos ni se aceptan nombres peligrosos.
- **Tipos aceptados:** PDF, JPG/JPEG, PNG y WEBP. Se valida el mimetype **y** que la extensión corresponda (un `virus.exe` con mimetype PDF se rechaza).
- **Tamaño máximo:** 5 MB, y un solo archivo por request.
- **Errores de carga:** los errores de Multer se traducen a errores del proyecto y van al middleware global.

Los routers solo usan los middlewares exportados: `router.post('/:uid/documents', uploadUserDocument, files.uploadUserDocument)`.

### Metadatos que se guardan

```json
{
  "_id": "6790...",
  "originalName": "dni-frente.pdf",
  "fileName": "1768566000000-3f9a1c2b7d4e5f60.pdf",
  "path": "users/documents/1768566000000-3f9a1c2b7d4e5f60.pdf",
  "mimeType": "application/pdf",
  "size": 48213,
  "documentType": "IDENTIFICATION",
  "uploadedAt": "2027-02-06T16:00:00.000Z"
}
```

Se guardan en `documents` (usuario) o `receipts` (pedido y entrega). La respuesta devuelve la entidad actualizada y el archivo recién subido.

### Validaciones y errores

Responden con el formato general del proyecto (`{ status: "error", error: { code, message, details, ... } }`):

| Caso | HTTP | Código |
|---|---|---|
| No se envió archivo | 400 | `FILE_REQUIRED` |
| El archivo llegó en otro campo (ej. `archivo` en vez de `document`) | 400 | `UNEXPECTED_FILE_FIELD` |
| `documentType` falta, no existe o no corresponde al rol | 400 | `INVALID_DOCUMENT_TYPE` |
| Usuario, pedido o entrega inexistente | 404 | `USER_NOT_FOUND` / `ORDER_NOT_FOUND` / `DELIVERY_NOT_FOUND` |
| Más de 5 MB | 413 | `FILE_TOO_LARGE` |
| Tipo o extensión no permitidos | 415 | `INVALID_FILE_TYPE` |
| Falla al escribir el archivo o registrar los metadatos | 500 | `FILE_SAVE_FAILED` |

Si la validación falla **después** de que Multer guardó el archivo (por ejemplo, el usuario no existe), el archivo se borra: no quedan archivos sueltos sin entidad.

### Logs

El logger registra: carga exitosa (`info`), comprobante asociado a un pedido o entrega (`info`), intento de subir un tipo no permitido (`warning`), errores de validación (`warning`, desde el middleware) y fallas al guardar (`error`).

### Cómo probarlo

Desde Swagger (`/api/docs` → Files → Try it out → elegir archivo) o con curl:

```bash
# Documento de usuario
curl -X POST http://localhost:8080/api/users/<uid>/documents \
  -F "documentType=IDENTIFICATION" -F "document=@./dni.pdf"

# Comprobante de pedido
curl -X POST http://localhost:8080/api/orders/<oid>/receipts -F "receipt=@./factura.pdf"

# Errores
curl -X POST http://localhost:8080/api/users/<uid>/documents -F "documentType=IDENTIFICATION"          # 400 FILE_REQUIRED
curl -X POST http://localhost:8080/api/users/<uid>/documents -F "documentType=X" -F "document=@./dni.pdf"   # 400 INVALID_DOCUMENT_TYPE
curl -X POST http://localhost:8080/api/users/<uid>/documents -F "documentType=IDENTIFICATION" -F "document=@./notas.txt"  # 415
```

## Testing

### Herramientas

| Herramienta | Para qué |
|---|---|
| **Mocha** | Organiza y ejecuta los tests (`describe` / `it`, hooks `before` / `beforeEach` / `after`) |
| **Chai** | Valida los resultados (`expect(...).to.equal(...)`) |
| **Supertest** | Hace las peticiones HTTP directo sobre la app de Express, **sin abrir un puerto** |
| **mongodb-memory-server** | Levanta una MongoDB temporal en memoria solo para los tests |
| **cross-env** | Setea `NODE_ENV=test` igual en Windows, Mac y Linux |

### Cómo ejecutarlos

```bash
npm install
npm test
```

`npm test` corre `cross-env NODE_ENV=test mocha`. La configuración de Mocha está en `.mocharc.json` (carpeta `tests/`, archivos `*.test.js`, hooks globales en `tests/setup.js`).

> La **primera vez**, mongodb-memory-server descarga el binario de MongoDB (necesita internet y puede tardar un par de minutos). Las siguientes corridas usan la copia guardada.

### Entorno de testing separado

- **Variables propias:** con `NODE_ENV=test` se carga `.env.test` en lugar de `.env` (lo decide `src/config/env.config.js`). Tiene su propio puerto y `LOG_LEVEL=error`, y no tiene datos sensibles.
- **Base de datos separada:** no hace falta crear ninguna. `tests/setup.js` levanta una MongoDB en memoria, se conecta antes de todos los tests y al final borra la base y la apaga. **La base de desarrollo nunca se toca.**
- **Opcional, base real de testing:** si se define la variable `MONGODB_URI_TEST` (por ejemplo `mongodb+srv://.../shipnow_test`), se usa esa base en lugar de la de memoria. Por seguridad, el nombre tiene que contener `test`.
- **App separada del servidor:** `src/app.js` exporta la app de Express y `src/server.js` es el único que conecta a Mongo y hace `listen`. Los tests importan `app.js`.
- **Logs:** en test la consola de Winston queda en silencio y no se escriben archivos en `logs/`.
- **Archivos:** en test los uploads van a `tests/.uploads-tmp` (definido en `.env.test`), que se vacía antes de cada test de archivos y se borra al terminar la suite.

| Variable | ¿Necesaria? | Dónde |
|---|---|---|
| `NODE_ENV=test` | Sí (la pone `npm test`) | script de `package.json` |
| `PORT`, `MONGODB_URI`, `LOG_LEVEL`, `UPLOAD_DIR` | Sí | `.env.test` (ya incluido en el repo) |
| `MONGODB_URI_TEST` | No | Solo si se quiere usar una base de testing real en vez de la de memoria |

### Datos de prueba y limpieza

- Los datos se crean **dentro de cada test** con helpers (`createUser`, `createOrder`) o con el módulo de mocks. No se usan datos cargados a mano ni datos reales.
- Cada archivo tiene un `beforeEach(clearDatabase)` que vacía todas las colecciones antes de cada test, así **ningún test depende de otro ni del orden** en que corren.
- Al final de toda la suite, `afterAll` borra la base de testing completa.
- La suite pasa dos veces seguidas sin borrar nada a mano.

### Qué se valida

Cada test comprueba el **status HTTP** y la **estructura del body**. En los errores se valida el formato del Módulo 3 con el helper `expectError`: `status: "error"`, y en `error` el `code` del diccionario, `message`, `path`, `method` y `timestamp`.

### Módulos cubiertos (71 tests)

| Módulo | Casos de éxito | Casos de error |
|---|---|---|
| **Users** | Listar (estructura, sin `isMock`/`__v`), filtrar por rol, obtener por id, crear (rol por defecto y email normalizado), modificar, desactivar | Rol inválido 400, id inexistente 404, id inválido 400, datos incompletos 400, email repetido 409, update vacío 400 |
| **Orders** | Crear con datos válidos (total calculado en el servidor), listar y filtrar por estado, obtener por id, recorrer todos los estados | Sin items, cantidad 0, dirección incompleta, prioridad inválida (400), cliente inexistente 404, pedido inexistente 404, id inválido 400, transición no permitida 409, pedido cancelado 409, estado desconocido 400 |
| **Deliveries** | Listar, cambiar estado y sincronizar el pedido (`IN_TRANSIT`, `DELIVERED` con `deliveredAt`) | Entrega inexistente 404, transición no permitida 409, estado desconocido 400 |
| **Mocks** | Generar users/couriers/orders/deliveries (sin guardar y con relaciones correctas), carga por body y por query, escenario completo, borrado de mocks | Cantidades `-5`, `0`, `2.5`, `abc`, `1000` → 400, negativa por body 400, colección inexistente 400, falla de MongoDB durante la carga 500 (sin datos a medias) |
| **Files** | Documento de usuario (carpeta, nombre generado, metadatos, listado), licencia de repartidor en `users/licenses`, comprobante de pedido y de entrega | Sin archivo 400, campo equivocado 400, tipo de documento inválido 400, licencia para un no repartidor 400, usuario/pedido/entrega inexistente 404 (sin dejar archivo), tipo no permitido 415, extensión falsa 415, más de 5 MB 413 |
| **Logger** | `GET /api/loggerTest` devuelve los 6 niveles y la configuración de test | — |
| **Swagger** | `GET /api/docs/` sirve la UI; `GET /api/docs.json` tiene los tags, paths y schemas | Coherencia: los errores documentados (400/404/409) son los que se testean |
| **General** | `GET /api/health` | Ruta inexistente 404 `ROUTE_NOT_FOUND`, JSON mal formado 400 `INVALID_JSON` |

## Documentación con Swagger

La documentación de la API está escrita con **OpenAPI 3** y se ve con **Swagger UI**.

| Ruta | Qué es |
|---|---|
| `GET /api/docs` | Swagger UI: se puede leer cada endpoint y probarlo con "Try it out" |
| `GET /api/docs.json` | La especificación OpenAPI en JSON (sirve para importarla en Postman) |

### Cómo usarla

1. Levantar el servidor: `npm run dev`.
2. Abrir http://localhost:8080/api/docs en el navegador.
3. Elegir un endpoint → **Try it out** → completar parámetros o body → **Execute**.

Sugerencia para probar con datos: ejecutar primero `POST /mocks/seed/all` (tag Mocks) y después copiar algún `_id` de `GET /users`, `GET /orders` o `GET /deliveries`.

### Cómo está organizada

La configuración de Swagger está **separada de la lógica de rutas**:

- `src/docs/swagger.config.js`: información general (nombre, versión, descripción, propósito, servidor local `http://localhost:<PORT>/api`) y los tags.
- `src/docs/components.js`: schemas y respuestas reutilizables. Toma los valores de `constants/` y del diccionario de errores, así la documentación no se desactualiza si cambia un enum.
- `src/docs/paths/*.yaml`: un archivo por módulo con los endpoints.
- `src/routes/docs.routes.js`: solo monta la UI en `/api/docs`.

### Módulos documentados (tags)

| Tag | Endpoints |
|---|---|
| **Users** | `GET/POST /users`, `GET/PUT/DELETE /users/{uid}` |
| **Products** | `GET/POST /products`, `GET/PUT/DELETE /products/{pid}` |
| **Orders** | `GET/POST /orders`, `GET /orders/{oid}`, `PATCH /orders/{oid}/status` |
| **Deliveries** | `GET /deliveries`, `GET /deliveries/{did}`, `PATCH /deliveries/{did}/status` |
| **Mocks** | `GET /mocks/users|couriers|orders|deliveries`, `POST /mocks/seed`, `POST /mocks/seed/all`, `DELETE /mocks` |
| **Files** | `POST /users/{uid}/documents`, `GET /users/{uid}/documents`, `POST /orders/{oid}/receipts`, `POST /deliveries/{did}/receipts` (multipart/form-data) |
| **Logger** | `GET /loggerTest` (aclarado como herramienta interna, no funcionalidad de negocio) |
| **Health** | `GET /health` |

Cada endpoint documenta método, ruta, descripción, parámetros de ruta y query, body esperado, respuesta exitosa y todas las respuestas de error que puede devolver.

### Schemas reutilizables

`User`, `UserInput`, `Product`, `ProductInput`, `Order`, `OrderInput`, `OrderItem` (item de pedido), `Address`, `Delivery`, `StatusChange`, `SuccessResponse`, `MessageResponse`, `ErrorResponse` y `MockSeedResult`.

### Errores documentados

Las respuestas de error usan el schema `ErrorResponse` y tienen ejemplos reales:

| Respuesta | Código | Dónde aparece |
|---|---|---|
| `BadRequest` | 400 `VALIDATION_ERROR` / `INVALID_JSON` | Altas y modificaciones con datos inválidos |
| `InvalidId` | 400 `INVALID_ID` | Cualquier `{id}` con formato inválido |
| `*NotFound` | 404 `USER_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `ORDER_NOT_FOUND`, `DELIVERY_NOT_FOUND` | Recursos inexistentes |
| `EmailConflict` / `SkuConflict` | 409 | Email o SKU repetido |
| `InvalidOrderStatus` / `InvalidDeliveryStatus` | 409 | Transición de estado no permitida |
| `InvalidMockQuantity` / `InvalidMockRequest` | 400 `INVALID_MOCK_QUANTITY` / `INVALID_MOCK_COLLECTION` | Cantidad negativa, cero, decimal, texto o mayor a 100; colección inexistente |
| `MockSeedFailed` | 500 `MOCK_SEED_FAILED` | Falla de MongoDB durante la carga de mocks |
| `InternalError` | 500 `INTERNAL_ERROR` | Error inesperado |

La API no tiene autenticación, por eso no se documentan respuestas 401/403.

### Aclaraciones para probar

- `POST /mocks/seed` y `POST /mocks/seed/all` aceptan los parámetros **en el body JSON** (`{ "qty": 10, "coleccion": "pedidos" }`) **o por query** (`?qty=10&coleccion=pedidos`). Si vienen en los dos, gana el body.
- Los `GET /mocks/...` devuelven los datos directamente (sin el envoltorio `status`/`payload`), porque no son recursos guardados.
- El servidor que figura en Swagger usa el `PORT` del `.env`.

## Logging (Winston)

ShipNow usa **[Winston](https://github.com/winstonjs/winston)** como logger centralizado. Está configurado en un solo lugar, `src/config/logger.config.js`, y el resto del proyecto lo importa con `import { logger } from '../config/index.js'`. No quedan `console.log` en el código.

### Niveles

| Nivel | Prioridad | Para qué se usa en ShipNow |
|---|:-:|---|
| `fatal` | 0 | Fallas críticas: configuración inválida, no se pudo conectar a MongoDB al iniciar, excepciones no capturadas |
| `error` | 1 | Errores inesperados del servidor (500) y fallas al cargar mocks en MongoDB |
| `warning` | 2 | Errores esperados o de negocio (400/404/409): cantidad inválida de mocks, pedido no encontrado, ruta inexistente, transición de estado inválida, pedido sin repartidor, entrega fallida, pérdida de conexión con MongoDB |
| `info` | 3 | Servidor iniciado, conexión a MongoDB, pedido creado, cambio de estado, mocks insertados o eliminados |
| `http` | 4 | Cada request: método, ruta, status y duración (`GET /api/orders 200 - 4.2 ms`) |
| `debug` | 5 | Detalle para desarrollo (por ejemplo, generación de mocks sin guardar) |

Formato: `fecha hora [nivel] mensaje {datos extra}`

```
2027-01-16 10:12:03 [info] Servidor ShipNow escuchando en el puerto 8080
2027-01-16 10:12:03 [info] Conexión a MongoDB establecida (development)
2027-01-16 10:14:21 [warning] Pedido 67a1... sin repartidor asignado
2027-01-16 10:15:09 [warning] INVALID_MOCK_QUANTITY en GET /api/mocks/users?qty=-1: La cantidad "qty" no puede ser negativa {"details":{"param":"qty","value":"-1","min":1,"max":100}}
2027-01-16 10:16:40 [error] INTERNAL_ERROR en GET /api/orders: connection reset
```

### Comportamiento según el entorno (`NODE_ENV`)

| Entorno | Nivel mínimo | Consola | Archivos |
|---|---|---|---|
| `development` | `debug` (muestra todo) | Con colores | Sí |
| `production` | `info` (no muestra `http` ni `debug`) | Sin colores | Sí |
| `test` | `error` | No (silenciada) | No (para no generar archivos al correr tests) |

`LOG_LEVEL` permite forzar otro nivel mínimo sin tocar el código (por ejemplo `LOG_LEVEL=http` en producción para investigar un problema).

### Archivos de logs y rotación

Se guardan en la carpeta `logs/` (configurable con `LOG_DIR`), con rotación diaria usando `winston-daily-rotate-file`:

| Archivo | Qué guarda | Rotación |
|---|---|---|
| `logs/error-AAAA-MM-DD.log` | **Solo** `error` y `fatal` (nunca `info` ni `debug`) | Un archivo por día, máximo 20 MB, se conservan 14 días |
| `logs/app-AAAA-MM-DD.log` | Historial general desde `info` | Un archivo por día, máximo 20 MB, se conservan 7 días y los viejos se comprimen (`.gz`) |

Cuando un archivo pasa los 20 MB se abre otro el mismo día, y los que superan los días de conservación se borran solos. Así los logs no crecen sin control.

### Qué se ignora en Git

En `.gitignore`: la carpeta `logs/`, cualquier `*.log`, los comprimidos `*.log.gz` y los archivos de control de la rotación (`.*-audit.json`). Los logs generados por la aplicación nunca se suben al repositorio.

### Endpoint de prueba del logger

`GET /api/loggerTest` es una **herramienta interna** (no es funcionalidad del negocio). Genera un log de cada nivel para comprobar que salen por consola y que se guardan en los archivos que corresponden.

```bash
curl http://localhost:8080/api/loggerTest
```

```json
{
  "status": "success",
  "message": "Se generó un log de cada nivel",
  "payload": {
    "entorno": "production",
    "nivelMinimo": "info",
    "nivelesQueSeMuestran": ["fatal", "error", "warning", "info"],
    "nivelesQueNoSeMuestran": ["http", "debug"],
    "archivos": {
      "errores": "logs/error-AAAA-MM-DD.log (solo error y fatal)",
      "general": "logs/app-AAAA-MM-DD.log (desde info)"
    }
  }
}
```

Para verificar: en `development` se ven los 6 niveles en la consola; en `logs/error-<fecha>.log` aparecen solo las líneas `[error]` y `[fatal]`.

## Manejo de errores

Todos los errores pasan por una **capa común**:

1. Los **services** detectan el problema y lanzan un error del dominio (por ejemplo `throw new OrderNotFoundError(id)`).
2. Los **controllers** no responden errores: solo hacen `next(error)`.
3. El **middleware global** (`src/middlewares/error.middleware.js`) es el único que arma la respuesta y además registra el error con Winston (`warning` si es esperado, `error` si es inesperado). También traduce errores de librerías: JSON mal formado, `ValidationError` y `CastError` de Mongoose, clave duplicada de MongoDB (`11000`) y caída de la base.
4. Las rutas inexistentes también llegan al middleware como `ROUTE_NOT_FOUND`.

### Estructura de la respuesta de error

Siempre es la misma:

```json
{
  "status": "error",
  "error": {
    "code": "ORDER_NOT_FOUND",
    "message": "Pedido no encontrado",
    "details": { "id": "000000000000000000000000" },
    "path": "/api/orders/000000000000000000000000",
    "method": "GET",
    "timestamp": "2027-01-09T16:00:00.000Z"
  }
}
```

- `code`: identificador estable del diccionario (el cliente puede depender de él).
- `message`: explicación para personas.
- `details`: datos extra del caso (campo inválido, valores permitidos, etc.). Solo aparece cuando aporta algo.
- En los errores `500` inesperados nunca se expone el detalle interno; en `NODE_ENV=development` se agrega `stack` para depurar.

### Diccionario de errores (`src/errors/dictionary.js`)

| Código | HTTP | Cuándo |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Datos obligatorios faltantes o con formato inválido |
| `INVALID_JSON` | 400 | El body no es JSON válido |
| `INVALID_ID` | 400 | El id no tiene formato de ObjectId |
| `INVALID_MOCK_QUANTITY` | 400 | Cantidad de mocks negativa, cero, decimal, no numérica, repetida o mayor a 100 |
| `INVALID_MOCK_COLLECTION` | 400 | `coleccion` no es `usuarios`, `repartidores`, `pedidos` ni `entregas` |
| `EMPTY_UPDATE` | 400 | Un PUT sin campos para actualizar |
| `ROUTE_NOT_FOUND` | 404 | La ruta no existe |
| `USER_NOT_FOUND` / `PRODUCT_NOT_FOUND` / `ORDER_NOT_FOUND` / `DELIVERY_NOT_FOUND` | 404 | El recurso no existe |
| `EMAIL_ALREADY_EXISTS` / `DUPLICATE_SKU` / `DUPLICATE_KEY` | 409 | Valor único repetido |
| `INVALID_ORDER_STATUS` / `INVALID_DELIVERY_STATUS` | 409 | Transición de estado no permitida |
| `MOCK_SEED_FAILED` | 500 | Falló la inserción de datos de prueba en MongoDB (se deshace lo insertado en ese lote) |
| `DATABASE_ERROR` | 503 | MongoDB no responde |
| `INTERNAL_ERROR` | 500 | Cualquier error inesperado |

### Cómo probar los casos inválidos

Con el servidor levantado (`npm run dev`):

```bash
# Mocks
curl "http://localhost:8080/api/mocks/users?qty=-5"                 # 400 INVALID_MOCK_QUANTITY (negativa)
curl "http://localhost:8080/api/mocks/users?qty=abc"                # 400 INVALID_MOCK_QUANTITY
curl "http://localhost:8080/api/mocks/orders?qty=1000"              # 400 INVALID_MOCK_QUANTITY (máximo 100)
curl -X POST "http://localhost:8080/api/mocks/seed?qty=3&coleccion=gatos"   # 400 INVALID_MOCK_COLLECTION
curl -X POST "http://localhost:8080/api/mocks/seed/all?orders=-1"   # 400 INVALID_MOCK_QUANTITY

# Recursos inexistentes e ids inválidos
curl http://localhost:8080/api/users/000000000000000000000000       # 404 USER_NOT_FOUND
curl http://localhost:8080/api/orders/000000000000000000000000      # 404 ORDER_NOT_FOUND
curl http://localhost:8080/api/orders/abc                           # 400 INVALID_ID
curl http://localhost:8080/api/no-existe                            # 404 ROUTE_NOT_FOUND

# Datos inválidos y conflictos
curl -X POST http://localhost:8080/api/users -H "Content-Type: application/json" -d "{\"first_name\":\"Ana\"}"   # 400 VALIDATION_ERROR
curl -X POST http://localhost:8080/api/users -H "Content-Type: application/json" -d "{mal json"                   # 400 INVALID_JSON
curl -X PATCH http://localhost:8080/api/orders/<id-pendiente>/status -H "Content-Type: application/json" -d "{\"status\":\"DELIVERED\"}"  # 409 INVALID_ORDER_STATUS
```

**Falla durante la carga en MongoDB:** si la base se cae a mitad de un `POST /api/mocks/seed`, la respuesta es `500 MOCK_SEED_FAILED` y se borra lo que se había insertado en ese lote, para no dejar datos huérfanos. Para probarlo: levantar la API, cortar la conexión a internet (o pausar el cluster de Atlas) y llamar a `POST /api/mocks/seed?qty=5`.

## Módulo de mocking — `/api/mocks`

Genera usuarios, repartidores, pedidos y entregas de prueba con [Faker](https://fakerjs.dev/) en español. La lógica respeta las capas:

```
routes/mocks.routes.js → controllers/mocks.controller.js → services/mocks.service.js → repositories (user, order, delivery) → models
                                                               ↑
                                                     mocks/generators.js (fábricas de datos)
```

Las rutas solo conectan paths con el controller; los generadores solo arman objetos; el service decide qué y cuánto generar y le pide a los repositories que guarden.

### Endpoints que devuelven datos simulados (no guardan nada)

| Método | Ruta | Devuelve |
|---|---|---|
| GET | `/api/mocks/users?qty=5` | Clientes (`USER`, y algún `ADMIN`) |
| GET | `/api/mocks/couriers?qty=5` | Repartidores (`COURIER`, con vehículo) |
| GET | `/api/mocks/orders?qty=5` | `{ users, orders }`: pedidos que apuntan a esos usuarios |
| GET | `/api/mocks/deliveries?qty=5` | `{ couriers, orders, deliveries }`: entregas con su pedido y repartidor |

`qty` es opcional (por defecto 5, máximo 100). Fuera de rango responde **400**.

Ejemplo `GET /api/mocks/users?qty=2`:

```json
[
  { "_id": "6b26...", "first_name": "Ana", "last_name": "Pérez", "email": "ana.perez.x7k2p@test.com", "phone": "11 4567 8901", "role": "USER", "active": true, "vehicle": null },
  { "_id": "6b27...", "first_name": "Luis", "last_name": "Gómez", "email": "luis.gomez.m3q8a@test.com", "phone": "351 234 5678", "role": "USER", "active": true, "vehicle": null }
]
```

### Endpoints que insertan en MongoDB

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/api/mocks/seed?qty=10` | Inserta 10 usuarios. Con `&coleccion=` se elige: `usuarios`, `repartidores`, `pedidos` o `entregas`. También acepta body `{ "qty": 10, "coleccion": "pedidos" }` |
| POST | `/api/mocks/seed/all?users=10&couriers=3&orders=20` | Carga un escenario completo y relacionado |
| DELETE | `/api/mocks` | Borra solo lo generado por el mocking (`isMock: true`) |

```json
POST /api/mocks/seed?qty=10
201 { "insertados": 10, "coleccion": "usuarios", "detalle": { "usuarios": 10, "repartidores": 0, "pedidos": 0, "entregas": 0 } }
```

Si se piden `pedidos` o `entregas`, también se insertan los usuarios y repartidores necesarios para que las referencias existan (aparecen en `detalle`).

### Relaciones y reglas que respetan los datos

- **Pedido → usuario:** cada pedido apunta (`user`) a un cliente que existe en el mismo lote.
- **Entrega → pedido:** cada entrega apunta (`order`) a un pedido del lote; hay como máximo una entrega por pedido.
- **Entrega → repartidor:** `courier` siempre es un usuario con rol `COURIER`.
- **Estados coherentes** (`DELIVERY_STATUS_BY_ORDER` en constants):
  - pedido `PENDING` o `CANCELLED` → todavía sin entrega;
  - `CONFIRMED` → entrega `ASSIGNED`;
  - `IN_TRANSIT` → entrega `PICKED_UP` o `IN_TRANSIT`;
  - `DELIVERED` → entrega `DELIVERED` con `deliveredAt`.
- **Totales:** el `total` del pedido es la suma de `quantity × unitPrice` de sus ítems.
- **Constantes:** roles, estados y prioridades salen siempre de `src/constants`, sin strings sueltos.
- **Datos de prueba marcados:** todo lo generado lleva `isMock: true` (no se muestra en las respuestas), así se puede borrar sin tocar datos reales.

### Cómo probarlo

```bash
npm install
npm run dev
# en otra terminal, o desde Postman:
curl "http://localhost:8080/api/mocks/users?qty=2"
curl "http://localhost:8080/api/mocks/deliveries?qty=3"
curl -X POST "http://localhost:8080/api/mocks/seed?qty=10"
curl -X POST "http://localhost:8080/api/mocks/seed/all?users=10&couriers=3&orders=20"
curl "http://localhost:8080/api/users?role=COURIER"
curl -X DELETE "http://localhost:8080/api/mocks"
```

## ¿Por qué separar Service y Repository?

El **Repository** solo sabe *cómo* se guardan y buscan los datos. Encapsula Mongoose y aplica reglas de acceso que valen siempre: no devolver productos borrados ni usuarios inactivos, ocultar campos internos (`__v`, `deleted`) y ordenar por fecha. No es un "pasamanos" de `model.find()`: si mañana cambia la base o se agrega una caché, se modifica solo esta capa.

El **Service** sabe *qué* reglas tiene el negocio, sin conocer Express ni Mongoose:

- El estado del producto se calcula a partir del stock (`stock > 0` → `AVAILABLE`, si no `OUT_OF_STOCK`). El cliente no lo puede mandar.
- El listado público muestra por defecto solo productos con stock.
- No puede haber dos productos con el mismo SKU ni dos usuarios con el mismo email.
- El email se normaliza (trim y minúsculas) y el rol tiene que ser uno de `USER_ROLES`.

Así cada regla se puede probar sin levantar un servidor ni una base de datos, y el **Controller** queda reducido a leer el request, llamar al service y devolver el status code correcto.
