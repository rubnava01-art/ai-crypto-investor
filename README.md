# Grow Business Platform

Sistema multifunción para operar un negocio desde un solo lugar: estudiar, invertir, crear, vender y gestionar clientes, facturas, inventario y equipo.

Antes se llamó AI Crypto Investor y empezó como una plataforma de trading de cripto. Hoy el trading es solo uno de sus módulos — y sigue en simulación.

🌐 En vivo: https://crypto-investor-web.onrender.com
🔌 API: https://crypto-investor-api.onrender.com

> **Aviso:** la inversión real está apagada. Todo lo de Invertir corre en simulación con datos DEMO claramente etiquetados. Nada aquí representa fondos reales. Ver `docs/risk-disclaimer.md`.

## Qué hace

| Módulo | Para qué sirve |
|---|---|
| **Estudiar** | Academia, clases, videos, manuales y recomendaciones de aprendizaje |
| **Invertir** | Señales, simulación y paper trading de BTC/ETH (simulación; trading real apagado) |
| **Crear** | Generación de copias y contenido con IA |
| **Gestor de Clientes (CRM)** | Contactos, origen, etiquetas, estado, notas e historial real |
| **Facturas** | Facturación y seguimiento de cobros |
| **Inventario** | Control de productos y existencias |
| **Talento humano** | Gestión del equipo y planillas |
| **Gestión de Riesgos** | Riesgos y mitigaciones del negocio |
| **Planillas** | Nómina y registros del personal |
| **Análisis de datos** | Reportes BI con agregación en SQL |
| **Espacio** | Revelaciones, emociones y notas del operador |
| **Correos** | Bandeja y registro de envíos |
| **Tienda** | Catálogo de productos y servicios reales (guías, academia, servicios) |
| **Recursos** | 27 herramientas, calculadora de publicidad y rutas de aprendizaje |
| **Referidos** | Campañas y seguimiento de referidos |
| **Desarrollo digital** | Proyectos y etapas de desarrollo |
| **Acceso** | Registro público y roles (prueba / admin / super admin) |
| **Asistente** | Asistente con contexto real de la plataforma |
| **Envíos** | Calculadora comparativa de envíos EE. UU. → México (simulación, no transmite fondos) |

**Planes:** Esencial $19/mes · Crecimiento $49/mes · Negocio Total $99/mes, con 14 días de prueba gratis. Sin pasarela de pago en línea todavía: el admin activa pruebas y suscripciones.

**Seguridad (protocolo Nukitch):** cifrado y endurecimiento (sesiones/JWT, cabeceras, secretos, rate limiting), auditoría diaria de vulnerabilidades y preparación post-cuántica (crypto-agility).

## Estado

- Plataforma unificada en vivo: FastAPI + Next.js, Postgres (Neon), desplegada en Render.
- 861 pruebas de backend en verde (una preexistente del PDF de Academia sigue en rojo).
- Trading real apagado por diseño: tope de $20, llave sin permiso de retiro, kill switch y solo órdenes manuales — y aun así desactivado hasta que el operador lo habilite.
- La Tienda arranca solo con productos reales del operador; el checkout es una solicitud de pedido por contacto, no un pago en línea.

## Inicio rápido (desarrollo)

Requisitos: Python 3.12+, Node 20+, Docker (opcional).

```bash
# 1. Configurar
cp .env.example .env
# Editar .env: JWT_SECRET_KEY (mínimo 32 caracteres aleatorios).
# Para una contraseña real de admin, generar un hash bcrypt y poner ADMIN_PASSWORD_HASH.

# 2. Backend
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
alembic upgrade head            # crea las tablas (o se crean solas al arrancar)
.venv/bin/uvicorn app.main:app --reload --port 8000
# Docs de la API: http://localhost:8000/docs

# 3. Frontend (otra terminal)
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
# Web: http://localhost:3000

# 4. Pruebas
cd backend && .venv/bin/python -m pytest tests/ -q
```

## Docker

```bash
cp .env.example .env   # luego editar los secretos
docker compose up --build
# API: http://localhost:8000 · Web: http://localhost:3000
```

## Configuración

Todos los secretos por variables de entorno (`.env`, nunca en el repo). Ver `.env.example`. Reglas clave:

- `JWT_SECRET_KEY` debe ser largo y aleatorio en cualquier entorno compartido.
- Las llaves de exchange, cuando se usen: solo lectura, sin permiso de retiro, con whitelist de IP en el exchange, guardadas en un gestor de secretos.
- `REAL_TRADING_ENABLED` se queda en `false` hasta cumplir los criterios de la Fase 8 (paper trading neto positivo por 30 días, drawdown aceptable, todas las pruebas en verde y confirmación escrita del operador).

## API (resumen)

Pública: `GET /api/health`. Todo lo demás requiere `Authorization: Bearer <JWT>` de `POST /api/auth/login`.

| Endpoint | Propósito |
|---|---|
| `GET /api/system/status` | modo, exchange/escáner/sim, kill switch |
| `GET /api/portfolio/balances` | equity/disponible (DEMO) |
| `GET /api/portfolio/performance` | P&L, drawdown, comisiones (DEMO) |
| `GET /api/signals` | lista de señales (DEMO) |
| `GET /api/strategies` | versiones de estrategia |
| `POST /api/scanner/start\|stop` | bandera del escáner |
| `GET/POST /api/simulation/modes\|mode` | sim/paper (`real` → 403) |
| `GET /api/operations` | órdenes y operaciones |
| `POST /api/orders` | ejecuta simulación/paper/sandbox; `mode=real` → **403**; requiere `Idempotency-Key` |
| `GET /api/risk/limits` | límites de riesgo |
| `POST /api/risk/kill-switch` | paro de emergencia (idempotente) |
| `GET /api/logs` | eventos del sistema |
| `GET /api/ai/status` | proveedor del modelo de IA y bandera demo (sin llaves) |
| `POST /api/ai/ask` | preguntas al asistente técnico (solo lectura, con límite, auditado) |
| `GET /api/ai/lessons` | lecciones aprendidas y resumen de calibración (español) |

Los endpoints que cambian estado aceptan `Idempotency-Key`: reintentos con la misma clave repiten la respuesta original en vez de re-ejecutar.

## Base de datos

Modelos SQLAlchemy en `backend/app/models/tables.py`. Migraciones con Alembic (`backend/alembic/`). SQLite en desarrollo; Postgres en producción (`DATABASE_URL`).

## Docs

- `docs/decisions/engine-choice.md` — Freqtrade vs motor propio (se eligió propio)
- `docs/licenses.md` — todas las dependencias son MIT/Apache-2.0/BSD
- `docs/IMPLEMENTED-vs-PENDING.md` — qué existe vs qué agrega cada fase
- `docs/risk-disclaimer.md`

## Supuestos declarados

1. Un solo operador en esta fase.
2. Capital inicial de $20 USD; solo spot; sin apalancamiento (forzado desde la Fase 3).
3. Los datos demo están claramente etiquetados y nunca se presentan como reales.
4. Un buen backtest no implica rentabilidad — declarado en la documentación y en la interfaz.
