# Frontends académicos en Vercel

Use tres proyectos nuevos ligados a la revisión aprobada de Primax-V2-Final. La versión de Node es 22.x. Cada proyecto tiene su propio vercel.json. Seleccione la raíz indicada, el comando npm run build y el directorio de salida de la tabla.

| Proyecto | Raíz | Salida | Configuración |
| --- | --- | --- | --- |
| FuelFlow | Frontend_1_FuelFlow | dist | FUELFLOW_PUBLIC_ORIGIN y BACKEND_ORIGIN con HTTPS, KIOSK_GATEWAY_SECRET privado, FUELFLOW_TERMINAL_CODE=PRIMAX-SUR-T01 y FUELFLOW_PRINT_DEMO=true. |
| Prime | Frontend_2_PrimaxPrime | www | PRIME_API_BASE_URL debe ser la URL HTTPS del gateway seguida de /api/v1. |
| Control | Frontend_3_PrimaxControl | dist | PRIMAX_CONTROL_API_URL=/api/v1, PRIMAX_CONTROL_PUBLIC_URL y BACKEND_ORIGIN con HTTPS, FUELFLOW_PUBLIC_ORIGIN del kiosco. |

Para operar T02 en la nube, cree una segunda instancia del proyecto FuelFlow con su origen propio, terminal PRIMAX-SUR-T02 y un ámbito de cookie independiente. Configure ese origen en FUELFLOW_T02_PUBLIC_ORIGIN de Control. Cada terminal requiere su propia identidad técnica.

El gateway HTTP y los dominios identity, catalog, commerce y administration requieren un host de aplicación independiente, con los nombres internos del gateway configurados para sus upstreams. El servicio de impresión demo y OCR deben ser alcanzables desde esa red. Use almacenamiento persistente y credenciales independientes para PostgreSQL y Redis. Mantenga las sesiones, firma de kiosco, servicios de datos y claves de integración en el servidor. Configure CORS con los orígenes HTTPS exactos de los frontends y use credenciales exclusivas de la entrega. El entorno privado de feria queda fuera de esta topología.

La instalación local está configurada para datos y pagos simulados. La receta de staging existente en Infrastructure/v2-staging documenta sus dependencias y la validación previa para el perfil académico. Antes de activar despliegues automáticos, configure los dominios, el backend HTTPS y su base separada, pruebe los rewrites de los proxies de FuelFlow y Control desde Preview, el inicio de sesión, la cookie de Control y el JWT de Prime en un navegador móvil. Los nombres de ejemplo no representan servicios provisionados.

En el candidato del cierre se repitió `npm run build` dos veces por frontend con `VERCEL=1` y orígenes HTTPS de laboratorio. Las salidas coincidieron archivo por archivo. Vercel sirve las interfaces y los proxies de FuelFlow y Control. El navegador de Prime habla directamente con el gateway. Configure el proveedor SMS y SMTP únicamente en el backend privado cuando estén disponibles. Las claves de integración y la firma HMAC de FuelFlow se almacenan en variables de servidor de cada entorno. Prime solo necesita la URL pública de la API. Para el recorrido con impresión simulada se usa el Compose académico, donde el proxy de kiosco habilita la ruta de impresión demo en loopback.
