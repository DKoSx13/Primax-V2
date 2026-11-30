# Tres aportes abiertos para el equipo

Cada guía se completa desde la cuenta de quien la pruebe y redacte. En el repositorio definitivo, elija una sola tarea, abra un issue con el título de la tabla y trabaje desde una rama propia creada a partir de main. Las tres guías se pueden preparar en paralelo.

| Issue | Archivo nuevo | Recorrido que debe reproducir el autor |
| --- | --- | --- |
| Guía de usuario de Primax Prime | Docs/guias/prime.md | Crear una cuenta sintética, iniciar sesión, vincular vehículo y consultar puntos. Registrar qué ve el usuario ante un DNI desconocido. |
| Guía operativa de FuelFlow | Docs/guias/fuelflow.md | Identificar T01 y T02, abrir una operación de demostración, comprobar el estado del surtidor y revisar el comprobante. Distinguir vista previa de impresión física. |
| Guía administrativa de Primax Control | Docs/guias/control.md | Entrar con el rol de demostración, seleccionar estación, consultar inventario y localizar una operación. Explicar los permisos que requirió el recorrido. |

## Plantilla para cada archivo

```md
# Guía de [aplicación]
## Objetivo y público
## Versión probada
Commit, fecha, navegador y tamaño de pantalla.
## Preparación
URL local, rol requerido y datos ficticios necesarios.
## Recorrido
Para cada paso, incluir acción, texto visible y resultado observado.
## Recuperación ante un error
Describir un caso reproducido y cómo continuar.
## Evidencia
Capturas propias con datos sintéticos y sin tokens, contraseñas ni datos personales.
## Límites
Indicar qué quedó pendiente de comprobar.
```

Incluya el hash probado y el número de issue en la descripción del pull request. Pida a otra persona que siga la guía desde una instalación local. Corrija los pasos que esa persona no pueda reproducir antes de solicitar el merge. La aplicación arranca independientemente de estos archivos.
