# ShipNow API — Pre-entrega Módulo 2: mocking y carga de datos de prueba

API REST para una **plataforma de logística**, hecha con Node.js, Express y MongoDB. Esta primera versión tiene las entidades **Products** y **Users**, organizadas en una arquitectura de 3 capas y con una configuración de entorno que se valida al arrancar.

## Tecnologías

- Node.js (ESM, `import`/`export`)
- Express
- MongoDB + Mongoose
- dotenv
- @faker-js/faker (datos simulados)

## Cómo correrlo localmente

```bash
git clone <url-de-este-repo>
cd <carpeta-del-repo>
npm install
cp .env.example .env      # en Windows: copy .env.example .env
# completá los valores del .env
npm run dev               # o npm start
```

La API queda en `http://localhost:8080/api` (o en el puerto que pongas en `PORT`).

### Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor (entero positivo) |
| `NODE_ENV` | `development`, `production` o `test` |
| `MONGODB_URI` | Cadena de conexión a MongoDB |

Si falta alguna o tiene un valor inválido, **la app no arranca** y muestra un error descriptivo. Por ejemplo, sin `MONGODB_URI`:

```
Error: Faltan variables de entorno obligatorias: MONGODB_URI. Copiá .env.example como .env y completá los valores.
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
│   └── index.js            # punto de entrada de la configuración
├── constants/index.js      # roles, estados de producto/pedido/entrega, prioridades, límites de mocks
├── mocks/generators.js     # fábricas de datos simulados (faker)
├── utils/
│   ├── constants.js        # reexporta las constantes
│   └── httpError.js        # error con código HTTP
├── models/                 # esquemas: product, user, order, delivery
├── repositories/           # único lugar que conoce Mongoose
├── services/               # lógica de negocio
├── controllers/            # única puerta de entrada HTTP (req/res)
├── routes/                 # solo conectan path → método del controller
└── middlewares/            # 404 y manejo de errores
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

Errores: `400` datos inválidos, `404` recurso inexistente, `409` SKU o email duplicado.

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
| POST | `/api/mocks/seed?qty=10` | Inserta 10 usuarios. Con `&coleccion=` se elige: `usuarios`, `repartidores`, `pedidos` o `entregas` |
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
