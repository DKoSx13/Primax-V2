# Publicación del candidato académico

El origen de trabajo es DKoSx13/Primax-V2, rama release/final-consolidation. El destino es un repositorio **independiente** llamado DKoSx13/Primax-V2-Final. Ejecute estos pasos cuando el acta de pruebas identifique el commit aprobado y la revisión de datos autorice el historial completo.

```sh
test "$(git branch --show-current)" = release/final-consolidation
test -z "$(git status --porcelain)"
git rev-parse HEAD
git fsck --connectivity-only
gitleaks git --log-opts=HEAD --redact
node tools/audit-secrets.cjs
```

Revise cada hallazgo antes de transferir el historial, incluidos identificadores de operaciones, evidencias de navegador y documentos adjuntos. Compare el commit con el registrado en el acta. Un hallazgo pendiente impide usar la ruta de publicación con historial. Si algún objeto contiene datos privados, prepare una exportación independiente revisada, con el hash del candidato y un mapa de procedencia. Mantenga la rama histórica en el repositorio de origen.

### Revisión del candidato

Gitleaks 8.28.0 encontró 473 coincidencias de `generic-api-key` en el historial de la rama, con el mismo total en el árbol de 40c733d. Se clasificaron por el contenido de la línea y su procedencia.

| Coincidencias | Clasificación |
| --- | --- |
| 378 | SHA-256 de manifiestos y evidencias, incluidos hashes del material utilizado en pruebas |
| 82 | Identificadores de incidencias SonarQube |
| 12 | UUID de operaciones o metadatos |
| 1 | Marcador de sustitución para `KIOSK_OPERATOR_PASSWORD_HASH` en el ejemplo de staging |

La inspección de los cuatro ZIP de Playwright buscó JWT, correos y encabezados de sesión en su contenido. No aparecieron esas coincidencias. El escáner de patrones, por sí solo, no certifica procedencia, datos personales o privacidad de todas las evidencias históricas. Ante evidencia histórica sin autorización de redistribución, use un snapshot independiente revisado.

Para la publicación con historial autorizado, autentique la cuenta propietaria con `gh auth login --hostname github.com --git-protocol https --web`, compruebe `gh auth status` y ejecute `gh auth setup-git`. Cree el destino vacío y privado para su revisión académica. Si el repositorio ya existe, compruebe el propietario y que la rama main esté vacía antes del primer push.

```sh
gh repo create DKoSx13/Primax-V2-Final --private
git remote add entrega https://github.com/DKoSx13/Primax-V2-Final.git
git remote get-url entrega
git push entrega HEAD:refs/heads/main
gh repo edit DKoSx13/Primax-V2-Final --default-branch main
git ls-remote entrega refs/heads/main
```

El hash remoto debe coincidir con el candidato aprobado. Solicite a un integrante una instalación desde un clon limpio del destino y registre el resultado. La tabla de responsabilidades está en [contribuciones](contribuciones.md).

### Alternativa de publicación por snapshot

Desde el árbol de trabajo limpio, con la revisión a publicar en HEAD, ejecute lo siguiente. Mantenga el directorio de salida separado de la rama de origen.

```sh
revision=$(git rev-parse HEAD)
salida=$(mktemp -d)
git archive "$revision" | tar -x -C "$salida"
git -C "$salida" init -b main
```

Revise el contenido exportado y retire del snapshot cualquier evidencia sin autorización de redistribución. Conserve en el repositorio de origen los archivos retirados. Anote el hash de origen y cualquier diferencia en `Docs/final/STATUS.md` dentro del snapshot. Verifique el contenido revisado antes de crear la rama remota.

```sh
cd "$salida"
git add .
node tools/audit-secrets.cjs
gitleaks dir --redact
```

Compare el resultado con la clasificación anterior y examine las diferencias antes de transferir el snapshot.

```sh
git commit -m "Publicar candidato académico Primax V2 desde $revision"
gh auth status
gh repo create DKoSx13/Primax-V2-Final --private
git remote add entrega https://github.com/DKoSx13/Primax-V2-Final.git
git push entrega main:main
git ls-remote entrega refs/heads/main
```

Si el destino ya existe, confirme que es el repositorio independiente de la cuenta y que su rama main está vacía antes de ejecutar el push. Tras verificar el destino, otorgue acceso de lectura al profesor si el repositorio está privado. Para publicación pública, habilite la visibilidad solo después de revisar los datos de la exportación.

Para el arranque en clase sin una cuenta GitHub, cambie la visibilidad del destino revisado y compruebe la lectura pública.

```sh
gh repo edit DKoSx13/Primax-V2-Final --visibility public --accept-visibility-change-consequences
GIT_TERMINAL_PROMPT=0 git -c credential.helper= ls-remote https://github.com/DKoSx13/Primax-V2-Final.git refs/heads/main
```

El ensayo final debe partir de otro directorio sin dependencias ni `.env`, siguiendo las tres órdenes de la sección Inicio desde GitHub del README.
