# ShipNow API — Pre-entrega Módulo 1: estructura profesional

API REST para una **plataforma de logística**, hecha con Node.js, Express y MongoDB. Esta primera versión tiene las entidades **Products** y **Users**, organizadas en una arquitectura de 3 capas y con una configuración de entorno que se valida al arrancar.

## Tecnologías

- Node.js (ESM, `import`/`export`)
- Express
- MongoDB + Mongoose
- dotenv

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
├── constants/index.js      # USER_ROLES, PRODUCT_STATUS, HTTP_STATUS (Object.freeze)
├── utils/
│   ├── constants.js        # reexporta las constantes
│   └── httpError.js        # error con código HTTP
├── models/                 # solo esquemas de Mongoose (product, user)
├── repositories/           # único lugar que conoce Mongoose
├── services/               # lógica de negocio
├── controllers/            # única puerta de entrada HTTP (req/res)
├── routes/                 # solo conectan path → método del controller
└── middlewares/            # 404 y manejo de errores
```

Flujo de dependencias: **Route → Controller → Service → Repository → Model**. Ningún controller importa Mongoose.

## Constantes del dominio

```js
USER_ROLES     = { ADMIN: 'ADMIN', USER: 'USER' }
PRODUCT_STATUS = { AVAILABLE: 'AVAILABLE', OUT_OF_STOCK: 'OUT_OF_STOCK' }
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

## ¿Por qué separar Service y Repository?

El **Repository** solo sabe *cómo* se guardan y buscan los datos. Encapsula Mongoose y aplica reglas de acceso que valen siempre: no devolver productos borrados ni usuarios inactivos, ocultar campos internos (`__v`, `deleted`) y ordenar por fecha. No es un "pasamanos" de `model.find()`: si mañana cambia la base o se agrega una caché, se modifica solo esta capa.

El **Service** sabe *qué* reglas tiene el negocio, sin conocer Express ni Mongoose:

- El estado del producto se calcula a partir del stock (`stock > 0` → `AVAILABLE`, si no `OUT_OF_STOCK`). El cliente no lo puede mandar.
- El listado público muestra por defecto solo productos con stock.
- No puede haber dos productos con el mismo SKU ni dos usuarios con el mismo email.
- El email se normaliza (trim y minúsculas) y el rol tiene que ser uno de `USER_ROLES`.

Así cada regla se puede probar sin levantar un servidor ni una base de datos, y el **Controller** queda reducido a leer el request, llamar al service y devolver el status code correcto.
