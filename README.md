# Primax V2 — FuelFlow, Prime y Control

Prototipo académico de autoservicio de combustible: FuelFlow para la terminal,
Primax Prime para clientes y Primax Control para personal autorizado. Conserva
PostgreSQL/Prisma, OCR local y las reglas de pago, reserva y cierre existentes.

## Inicio desde GitHub

Requisitos: Git y Docker Engine con Compose v2 o Docker Desktop en modo Linux.
Reservar como referencia 4 GB de memoria libre y 15 GB libres para imágenes, caché y volúmenes; la primera
construcción necesita Internet. No hace falta instalar Node, Python ni PostgreSQL.

```bash
git clone https://github.com/DKoSx13/Primax-V2-Final.git
cd Primax-V2-Final
docker compose up -d
```

No hay que copiar `.env.example`. Compose incluye valores públicos **solo para
demostración local**, construye las aplicaciones, espera PostgreSQL, aplica
migraciones y ejecuta los tres seeds originales sobre volúmenes nuevos propios.
El primer inicio puede tardar varios minutos. `docker compose ps -a` muestra
15 servicios saludables y dos jobs con código 0: `volume-guard` y `bootstrap`.
El guard rechaza volúmenes desconocidos; los siguientes arranques verifican el
estado, aplican únicamente las migraciones pendientes y conservan los datos de los seeds. [Guía vigente del Lote 4](Docs/astra/primax-lot4-compose-runbook.md).

| Aplicación | Directorio real | URL |
| --- | --- | --- |
| FuelFlow T01 | `Frontend_1_FuelFlow/` | http://127.0.0.1:28281 |
| FuelFlow T02 | `Frontend_1_FuelFlow/` | http://127.0.0.1:28284 |
| Prime: membresía, vehículos, saldo e historial | `Frontend_2_PrimaxPrime/` | http://127.0.0.1:28282 |
| Control: operación, inventario y permisos | `Frontend_3_PrimaxControl/` | http://127.0.0.1:28283 |
| API Gateway y salud agregada | `Backend/gateway/` | http://127.0.0.1:28200/api/v1/health |

Prime conserva su proyecto Android/Capacitor; no se necesita una APK. Todos los
frontends usan `/api/v1` en su propio origen. FuelFlow conserva además su gateway
de sesiones, firma HMAC y protección CSRF.

## Cuentas y recorrido demo

| Cuenta | Usuario | Contraseña demo |
| --- | --- | --- |
| Cliente Prime | `demo@primaxprime.pe` | `OriginalPrimeDemo2026!` |
| Administrador del sistema | `control-original@primax.local` | `OriginalControlDemo2026!` |
| Encargado | `encargado-original@primax.local` | `OriginalEncargadoDemo2026!` |
| Operador compatible con login anterior | `operador-original` | `OriginalOperadorDemo2026!` |

1. Abrir FuelFlow directamente: `PRIMAX-SUR-T01` está disponible automáticamente,
   sin iniciar sesión ni habilitarla desde Control. El dashboard muestra su estado
   en modo de solo lectura. Se conservan los bloqueos por fallos reales de seguridad.
2. Abrir FuelFlow, seleccionar idioma e iniciar. Usar `ABC-123` para el cliente
   demo o introducir manualmente otra placa válida. OCR acepta imágenes.
3. Elegir combustible y prepago con Yape o Plin demo. TARJETA conserva su
   restricción preexistente y no se certifica como recorrido válido. Los pagos
   digitales deben confirmarse en su flujo demo antes de autorizar el despacho.
4. Finalizar con boleta o factura demo. **No imprimir y finalizar** cierra normalmente;
   **Imprimir y finalizar** guarda un trabajo simulado e informa que no se imprimió papel.
5. Consultar el consumo en Prime y la operación/comprobante en Control.

Una atención vacía abandonada se recupera automáticamente después de dos minutos
sin actividad, verificando que no exista evidencia financiera, de inventario ni
incidencias pendientes. La sesión original mantiene su actividad mientras está
abierta y visible. Un pago o despacho pendiente nunca se elimina por tiempo:
requiere recuperar la sesión original o una intervención autorizada.
Ver [recuperación de terminal y logos PNG](Docs/architecture/recuperacion-terminal-y-logotipos.md).

Prime comienza sin saldo artificial. Su recarga demo permite probar postpago con
saldo Prime. Se mantienen precios confirmados, límites, idempotencia por
`operationId` e historial. No se acepta efectivo. Los comprobantes son
demostrativos: **no constituyen emisión electrónica SUNAT**.

Las boletas reciben `EB01-0001`, `EB01-0002`… y las facturas `FT01-0001`,
`FT01-0002`… desde PostgreSQL, con secuencias independientes y persistentes.
Cada venta conserva un único registro `Receipt`, visible en FuelFlow, Prime,
Control y el contrato de impresión. Reimprimir no emite otro número. Después de
9999 se continúa con 10000; un rollback puede dejar un hueco y nunca reutiliza
el valor reservado. [Implementación y validación](Docs/architecture/integracion-frontends-comprobantes.md).

## Arquitectura ejecutable

NestJS 11, Node 22, TypeScript, Prisma 6, PostgreSQL 17, Redis 7, JavaScript,
HTML/CSS, Nginx, Flask, OpenCV y Tesseract.

| Proceso / contenedor | Responsabilidad |
| --- | --- |
| `backend` | Gateway HTTP: rutas, correlación, timeouts y salud; sin reglas financieras |
| `identity-service` | Registro/login JWT, recuperación, kiosco, perfiles, membresías, vehículos y OCR |
| `catalog-service` | Combustibles, precios, estaciones, disponibilidad y beneficios |
| `commerce-service` | Autorizaciones, pagos, reservas, transacciones, saldo, puntos, canjes, comprobantes, terminales y asistencia |
| `administration-service` | Control, grants, consultas, incidencias, auditoría y gestión de inventario |
| `plate-recognition` | OCR Python independiente con credencial interna y fallback manual |
| `print-service` | Adaptador demo sin drivers ni impresión física |
| `fuelflow-gateway` | Frontera de seguridad específica del kiosco, conservada |

Los cuatro servicios NestJS tienen entradas distintas en `Backend/src/apps/` y
contenedores e imágenes independientes, construidas con los cuatro targets de `Backend/Dockerfile`. El build comparte dependencias y compila los dominios secuencialmente. Cada imagen incorpora el artefacto de su propio dominio con sus módulos y guardas comunes.
Gateway tiene una imagen ligera con solo su proxy. `Backend/src/main.ts` y
`AppModule` se conservan para herramientas anteriores; Compose no los ejecuta
como proceso de negocio. La imagen de inicialización puede compilar legacy para
reutilizar el seed existente, pero ejecuta únicamente el job de preparación.

La separación es gradual: un esquema PostgreSQL compartido, consultas cruzadas y
escrituras administrativas controladas por reglas existentes. Pagos, puntos,
saldo, inventario reservado y comprobante permanecen en el límite transaccional
comercial. No se afirma aislamiento total de datos ni diez servicios financieros
independientes. Ver [arquitectura](Docs/architecture/arquitectura.md).

## Estructura y API

```text
compose.yaml                 # despliegue local completo
Backend/src/apps/            # identity, catalog, commerce, administration
Backend/gateway/             # contrato de rutas y proxy
Backend/src/                 # módulos de negocio conservados
Backend/prisma/              # esquema, migraciones y seed
Frontend_1_FuelFlow/          # terminal web + gateway firmado
Frontend_2_PrimaxPrime/       # web + Android opcional
Frontend_3_PrimaxControl/     # administración web
PlateRecognition/            # OCR y fixtures
PrintAgent/                  # agente Windows real + adaptador demo Docker
Docs/architecture/           # diagnóstico, decisiones, despliegue y validación
Specs/                       # requisitos y referencias históricas
tools/                       # auditoría y pruebas transversales
```

Contratos públicos: [rutas del gateway](Backend/gateway/routes.cjs).
Swagger por dominio, disponible en modo local:

- http://127.0.0.1:28200/docs/identity/api/docs/
- http://127.0.0.1:28200/docs/catalog/api/docs/
- http://127.0.0.1:28200/docs/commerce/api/docs/
- http://127.0.0.1:28200/docs/administration/api/docs/

JSON: `/docs/<dominio>/api/docs-json`. Cada servicio valida JWT, sesiones, roles y
permisos independientemente; el gateway no sustituye esas validaciones.

## Persistencia y configuración

Volúmenes `postgres_data`, `redis_data`, `print_data` y `bootstrap_state`, bajo el
proyecto `primax-v2-final`. Se verifican propiedad y estado antes de usar
datos. PostgreSQL usa el subdirectorio `pgdata`; el marcador de propiedad queda
fuera de él. Migraciones con `prisma migrate deploy` y tres seeds originales
solo en la inicialización propia. Reiniciar conserva datos y no repone stock,
saldos ni contraseñas. No borrar volúmenes para resolver un error de arranque.

Los volúmenes antiguos y los de la copia de exposición permanecen fuera de esta
composición. No se importan ni migran automáticamente. Cambiar configuración de
seed o modificar SQL ya aplicado en una instalación inicializada provoca un rechazo
explícito para revisión, en lugar de modificarla silenciosamente.

`.env.example` contiene overrides opcionales. Puertos: `FRONTEND1_PORT`,
`FRONTEND1_T02_PORT`, `FRONTEND2_PORT`, `FRONTEND3_PORT`, `BACKEND_PORT`. Los servicios internos usan
DNS Docker y puertos del contenedor; PostgreSQL, Redis, OCR y dominios no publican
puertos. Se pueden cambiar las contraseñas demo antes del primer seed; una base
existente no recibe contraseñas nuevas automáticamente.

Reemplazar `JWT_SECRET`, `KIOSK_API_KEY`, `KIOSK_GATEWAY_SECRET`,
`OCR_SERVICE_SECRET` y contraseñas de bases en cualquier instalación privada real.
El demo escucha solo en loopback; no es una receta de producción. SMTP está
deshabilitado y los adaptadores comerciales permanecen en el código. No hay
dependencia obligatoria de Culqi, correo ni servicios de IA.

La estación se resuelve por `PRIMAX-SUR`, preservando el UUID existente; se puede
fijar `KIOSK_STATION_ID`. El kiosco admite localhost y 127.0.0.1 en su puerto.
Para imprimir físicamente, configurar el agente Windows compatible y establecer
`FUELFLOW_PRINT_DEMO=false`, reconstruyendo `frontend1`. El demo Linux no accede
al USB de Windows.

## Diagnóstico y parada

```bash
docker compose ps -a
docker compose logs --tail 100
docker compose logs -f backend commerce-service
docker compose restart postgres redis
docker compose stop
docker compose down
```

Los clientes conservan el UUID para recuperar/reintentar ante fallos. Los logs
del gateway incluyen `X-Request-Id`, dominio, estado y duración, sin cuerpos ni
credenciales. La salud agregada puede degradarse con otros dominios disponibles.

## Pruebas

Sin instalar Node en el anfitrión:

```bash
docker compose --profile test run --build --rm backend-tests npm test -- --silent
docker compose --profile test run --rm backend-tests node --test gateway/routes.test.cjs
docker compose --profile test run --rm backend-tests
docker compose exec plate-recognition python -m unittest test_ocr test_v11
```

El perfil `test` ejecuta Jest de src por defecto y no crea bases adicionales.
El runner histórico `scripts/test-compose.cjs`, que crea bases de prueba, no forma
parte del arranque ni de la validación del Lote 4. La evidencia vigente está en
[el informe del lote](Docs/astra/primax-lot4-compose-results.md).

Con Node para desarrollo: `npm test` en cada frontend y PrintAgent; en Backend,
`npm ci`, `npm run prisma:generate`, `npm run build`, `npm test`.
Los scripts históricos de smoke escriben datos demo y conservan sus perfiles
anteriores; no son pasos de instalación del original. El procedimiento vigente
de arranque, pruebas y persistencia está en la guía del Lote 4 enlazada arriba.

## Extensión y limitaciones

Para añadir un dominio, crear `Backend/src/apps/<dominio>/main.ts` con
`bootstrapDomain`, módulos, controladores/DTO y pruebas. Registrar contenedor,
healthcheck, rutas ordenadas en `Backend/gateway/routes.cjs`, origen en el gateway
y documentación. Definir primero propietario de datos y coordinación: una
transacción SQL no se puede distribuir mediante HTTP sin compensación y estados.

Límites actuales: esquema y guardas compartidos; núcleo comercial amplio; OCR
orientado a placas demo; impresora y cámara físicas no verificadas; sin emisión
fiscal ni cobros comerciales. Los tres diseños web se conservan. Las referencias
de staging en Infrastructure requieren revisión antes de otro despliegue.
El estado de publicación del repositorio independiente se registra en Docs/final/STATUS.md.

### Inspección local con DBeaver

Desde la raíz del candidato, habilite el puerto de administración opcional con
`docker compose -f compose.yaml -f compose.database-local.yaml up -d postgres`.
El puerto predeterminado es 26543 y escucha en 127.0.0.1. Puede elegir otro con
`POSTGRES_LOCAL_PORT`. Espere a que termine el servicio bootstrap antes de
crear el usuario de lectura. Con los valores locales predeterminados, ejecute una vez:

```sh
docker compose exec -T postgres psql -X -U astra_original -d primax_astra_original_local < Database/create-inspector.sql
docker compose exec postgres psql -X -U astra_original -d primax_astra_original_local -c '\password primax_inspector'
```

La segunda orden solicita la contraseña de forma interactiva y permite cambiarla.
En DBeaver seleccione PostgreSQL, host `127.0.0.1`, puerto `26543`, base
`primax_astra_original_local` y usuario `primax_inspector`. Si personalizó
`POSTGRES_DB` o `POSTGRES_USER`, sustituya los valores en las órdenes anteriores.
Abra el esquema public y el diagrama de las tablas Station y Pump para ver la
relación por stationId. Este usuario puede consultar las estaciones y surtidores
de demostración. Las cuentas, pagos y credenciales quedan fuera de sus permisos.

### Registro con identidad ficticia

El candidato Compose comprueba la edad de quien se registra con DNI mediante un catálogo académico local. Los DNI sintéticos `00000001` y `00000002` corresponden a personas adultas. `00000003` tiene fecha de nacimiento ficticia 10 de marzo de 2020. Cada DNI admite una sola membresía. La comprobación usa la fecha de Lima y una edad mínima de 18 años. Se conserva el registro mediante pasaporte y el acceso a cuentas anteriores. La demostración funciona sin conexión a RENIEC.

### Verificación opcional de una cuenta Prime

En Prime abra **Membresía → Verificar mi cuenta**. El formulario permite solicitar y confirmar el código.

Con el JWT de una cuenta Prime, solicite un desafío mediante POST a
`/api/v1/auth/account-verification/request` con cuerpo JSON `{}`. En el modo local
la respuesta indica `local-demo` e incluye un `demoCode` para el ejercicio.
Confírmelo mediante POST a `/api/v1/auth/account-verification/confirm` con
`challenge` y `code`. Consulte el resultado mediante GET a
`/api/v1/auth/account-verification`. Use el encabezado Authorization Bearer
en las tres solicitudes. El código vence en cinco minutos, admite cinco
intentos y se consume una vez. Cada cuenta puede solicitar hasta tres códigos
por hora con un minuto entre envíos.

El adaptador opcional `google-sms` necesita un proyecto Identity Platform con
autenticación telefónica habilitada, la clave de sitio web del reCAPTCHA del proyecto en `GOOGLE_RECAPTCHA_SITE_KEY`, una clave restringida para Identity Toolkit
en `GOOGLE_IDENTITY_API_KEY`, salida HTTPS desde identity-service y un cliente
web autorizado que obtenga el token reCAPTCHA. Ese cliente envía `phone` en
formato E.164 y `captcha` al solicitar el desafío. Configure
`ACCOUNT_VERIFICATION_PROVIDER=google-sms` en el servicio únicamente después de
autorizar el proveedor y los costes. Google puede crear una identidad telefónica
al confirmar. La aplicación descarta los tokens de Google y conserva la sesión
Prime. La comprobación local acredita exclusivamente un ejercicio simulado. El SMS comprueba el acceso al número ingresado para ese desafío. La recuperación de contraseña Prime y la confirmación de correo de Control son flujos independientes que requieren SMTP. En el Compose académico SMTP está deshabilitado. El adaptador Google se prueba con respuestas simuladas; la entrega de SMS requiere una validación con un proyecto autorizado y salida HTTPS, fuera de las redes internas de la demostración.

## Entrega académica

La [instalación en Kubernetes](Infrastructure/kubernetes/README.md) usa los mismos servicios y conserva sus datos en PVC. La [guía Vercel](Docs/final/vercel.md) especifica los tres proyectos y el backend que necesitan. Consulte el [estado verificado](Docs/final/STATUS.md), el [procedimiento de publicación](Docs/final/publicacion.md) y las [guías reservadas al equipo](Docs/final/contribuciones.md).
