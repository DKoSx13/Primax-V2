# Estado de consolidación

Rama `release/final-consolidation`. Checkpoint de entrada `9b10abea657bcd431fbfcce8b6199a21fd772208`. Misión 04 en curso.

Inspección inicial del 29 de noviembre de 2026. Árbol limpio al inicio. Debian dispone de 4 CPU, 5,8 GiB de RAM y 4,4 GiB disponibles. La raíz tiene 2,4 GiB libres y está al 96 %. El proyecto de feria tiene 15 contenedores en ejecución. Se preservan todos sus recursos.

Primer cambio documental en `Docs/final/STATUS.md`. Prueba focalizada de configuración con `docker compose config --quiet`. Pendiente validar arranque, actualización y regresión. Próximo paso: `docker compose config --images` para identificar imágenes reutilizables antes de construir.

Checkpoint documental c66255b. GitHub rechazó el push HTTPS por falta de autenticación. Se eligieron redes 10.248.220.0/24 y 10.248.221.0/24 tras inspeccionar las redes Docker. El proyecto predeterminado ahora es primax-v2-final. Cambios en compose.yaml, README.md y .env.example. Se validó la configuración renderizada. Falta probar los contenedores. Siguiente comprobación: `docker compose --dry-run up -d`.

Misión 03. El bootstrap admite nuevas migraciones al final de la secuencia histórica, compara el SHA-256 de cada SQL con el registro de Prisma y verifica las tablas del modelo. Mantiene la lectura del marcador anterior y reserva los seeds para la inicialización. El guard rechaza explícitamente el namespace de feria. Verificados la sintaxis Node, el rechazo de ese namespace y los 17 servicios activos de la configuración sin .env. En curso la prueba de instalación limpia en volúmenes nuevos del candidato. Siguen pendientes las pruebas de actualización, reinicio, repetición y operaciones.

Misión 05. Se documentó la conexión DBeaver por loopback y se añadió un rol de inspección limitado a Station y Pump. El SQL se ejecutó en PostgreSQL de laboratorio con los seeds históricos. Se comprobó SELECT sobre Pump, ausencia de permiso de lectura de User y de actualización de Pump, y el binding 127.0.0.1 del override. Pendiente prueba gráfica con DBeaver. El push de fe2e495 falló por falta de autenticación HTTPS.

Misión 03, laboratorio primax-v2-history-lab. Se inicializaron volúmenes nuevos con la imagen anterior primax-final01-init, 36 migraciones y 41 tablas. El bootstrap del candidato aplicó una migración SQL adicional de prueba, verificó 37 migraciones y 42 tablas, aceptó una segunda ejecución y rechazó una modificación del primer SQL histórico. El hash del pg_dump de los datos de aplicación coincidió antes, después de actualizar y después de reiniciar PostgreSQL. El ensayo cubre los datos presentes en el seed. Pendientes la prueba funcional sobre el conjunto completo y Redis.

Misión 04. Kustomize renderizó los manifiestos con kubectl v1.34.1. Incluye 15 Deployments, 15 Services, 4 PVC, configuración, referencias al Secret y 2 Jobs con arranque por etapas. Sin ejecución en un clúster. Siguiente paso de mayor prioridad: completar la instalación Compose sin .env.

Misión 12. Tres issues propuestos con archivos separados, recorridos reproducibles, plantilla y flujo de revisión desde cuentas personales en Docs/final/contribuciones.md. Quedan disponibles para los compañeros al publicar el repositorio definitivo.

Corrección de la misión 05 tras ensayar el acceso desde el host. Docker no publicó el puerto con PostgreSQL conectado exclusivamente a la red internal. El override opcional añade un bridge de administración dedicado. Con el puerto de laboratorio 26545 se comprobó una consulta SQL desde el host contra 127.0.0.1 y el binding efectivo con docker port.

Misión 07. Selección de Identity Platform por su flujo SMS de código más reCAPTCHA. Los métodos oficiales son [sendVerificationCode](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/sendVerificationCode) y [signInWithPhoneNumber](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/accounts/signInWithPhoneNumber). El código local se simula de manera explícita. No se habilitó facturación ni se solicitó un SMS.

Kubernetes. Se añadieron políticas de entrada de PostgreSQL y Redis y un subdirectorio uniforme para los PVC. El render comprueba 15 Deployments, 15 Services, 2 Jobs, 4 PVC y 2 NetworkPolicies. Su aplicación depende de un clúster con CNI que implemente NetworkPolicy.

Misión 06. Se incorporó el catálogo de identidad sintética, el control de 18 años según la fecha de Lima, los mensajes de registro y la migración incremental. La prueba unitaria cubrió la medianoche del cumpleaños y el DNI desconocido (2/2). En PostgreSQL aislado, la suite HTTP de registro terminó con 59/59, incluidos menor, adulto, desconocido, ausencia de documento y pasaporte. Fue necesario ajustar el tiempo de preparación del esquema en la VM. La misma ejecución cubrió la verificación local de cuenta en desarrollo.

Misiones 10 y 11. Las dos compilaciones de cada frontend produjeron árboles con SHA-256 idéntico en modo Vercel (dominio HTTPS de prueba). Pruebas unitarias de FuelFlow 195/195, Prime 33/33 y Control 38/38. PrintAgent 56/56, rutas de gateway y validaciones de staging 33/33. Falta repetir el build de Prime con el nuevo formulario de verificación. Se comprobó que gh tiene un token inválido. Gitleaks 8.28.0 examinó 95 commits hasta d91b711, con 473 coincidencias generic-api-key. Entre ellas hay hashes de archivos, UUID de operaciones y claves de incidencias Sonar. Los 473 hallazgos son coincidencias del escáner. Se difiere la transferencia hasta completar la revisión de privacidad y estabilidad.

## Cierre definitivo

Candidato retomado desde 2345bd7. Se conservó el trabajo pendiente de verificación y bootstrap. Prime distingue el desafío académico local del adaptador de Google Identity Platform. La recuperación por SMTP devuelve la misma respuesta para un correo inexistente o activo cuando el servicio está disponible. Las pruebas unitarias recién ejecutadas registran FuelFlow 195/195, Prime 33/33, Control 38/38 y PrintAgent 56 aprobadas, una omitida. La instalación limpia y la integración con PostgreSQL están en curso. GitHub CLI sigue rechazando el token y la descarga pública del destino aún no está verificada.

Regresión nueva del cierre. Backend compiló y aprobó 31 pruebas de autenticación y proveedores en seis suites. Playwright Prime aprobó 57/57 en 360×800, 390×844 y 412×915 después de corregir dos selectores desactualizados del registro por pasaporte. Gateway y staging, 35/35. Contratos, empaquetado y guardas de herramientas, 35/35. Los tres builds Vercel reprodujeron la misma salida en dos ejecuciones con orígenes HTTPS de laboratorio. La CLI Vercel reconoce la sesión, pendiente configurar el gateway HTTPS y el proyecto GitHub independiente.

El primer arranque desde clon limpio se interrumpió al observar presión de memoria durante las compilaciones paralelas de NestJS. El commit e34dc53 concentra el trabajo pesado en una etapa secuencial y mantiene las cuatro imágenes de dominio. La segunda prueba se ejecuta desde otro clon con el mismo comando y sin configuración local.

El nuevo render de Kubernetes con kubectl v1.34.1 conserva 15 Deployments, 15 Services, 4 PVC, 2 Jobs y 2 NetworkPolicies. Gitleaks 8.28.0 clasificó 473 coincidencias: 378 SHA-256, 82 identificadores de Sonar, 12 UUID y un marcador de sustitución. El auditor del árbol quedó sin hallazgos tras corregir el falso positivo de dos variables de ejemplo vacías. El destino devolvió 404 al conector GitHub, además del rechazo del token en gh. Se documentó la publicación con historial revisado y la ruta por snapshot.
