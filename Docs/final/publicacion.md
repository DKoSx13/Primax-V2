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

Para la publicación con historial autorizado, autentique la cuenta propietaria con `gh auth login` y compruebe `gh auth status`. Cree el destino vacío y privado para su revisión académica. Si el repositorio ya existe, compruebe el propietario y que la rama main esté vacía antes del primer push.

```sh
gh repo create DKoSx13/Primax-V2-Final --private
git remote add entrega https://github.com/DKoSx13/Primax-V2-Final.git
git remote get-url entrega
git push entrega HEAD:refs/heads/main
gh repo edit DKoSx13/Primax-V2-Final --default-branch main
git ls-remote entrega refs/heads/main
```

El hash remoto debe coincidir con el candidato aprobado. Solicite a un integrante una instalación desde un clon limpio del destino y registre el resultado. La tabla de responsabilidades está en [contribuciones](contribuciones.md).
