# Guía de práctica — GitHub Flow y GitHub Actions

## 1. Copiar el ZIP sin perder el historial

Tu repositorio ya existe y el primer push a main fue exitoso. Extrae el ZIP en Descargas (fuera del repositorio). El ZIP contiene una carpeta `ecommerce-devops`. Copia su CONTENIDO, incluidas las carpetas que empiezan con punto, cuando corresponda. No contiene `.git` ni debes ejecutar `git init` de nuevo.

En PowerShell:

```powershell
cd "$HOME/Proyectos/ecommerce-devops"
git status
git branch --show-current
```

Si estás en `main` con árbol limpio:

```powershell
git pull --ff-only origin main
git switch -c chore/ECOM-001-setup
```

Si ya creaste esa rama, usa `git switch chore/ECOM-001-setup` en vez de `-c`. Si hay cambios locales, revisa `git status` y no sobrescribas trabajo propio sin guardarlo. No necesitas otra cuenta de GitHub.

### Opción rápida para la clase: un solo PR inicial

Copia todos los archivos del ZIP a la raíz de tu repositorio, incluyendo `.github` y `.devcontainer` (reemplaza el README inicial si lo deseas). Abre VS Code con `code .`. Genera el lockfile y prueba Compose tal como indica el README. Ejecuta:

```powershell
git status
git add .
git diff --cached --stat
git commit -m "feat: ECOM-001 bootstrap full stack ecommerce and CI"
git push -u origin chore/ECOM-001-setup
```

En GitHub abre Pull requests -> New pull request (base `main`, compare `chore/ECOM-001-setup`). Revisa Files changed, crea el PR y observa Checks / Actions. El workflow CI ejecuta backend y frontend en paralelo; luego arranca los tres servicios para validar HTTP y PostgreSQL. Cuando todos estén verdes, usa Squash and merge o Merge pull request. Con una cuenta no puedes aprobar tu propio PR como revisor independiente. No configures una revisión humana obligatoria para esta práctica; sí puedes exigir checks cuando aparezcan y tu plan lo permita.

Después de integrar:

```powershell
git switch main
git pull --ff-only origin main
```

Si usaste squash y Git no permite borrar la rama local con `git branch -d`, déjala o elimínala con `git branch -D chore/ECOM-001-setup` solo tras confirmar el merge y que no hay cambios locales pendientes. GitHub permite eliminar la rama remota desde el PR integrado.

### Opción por etapas (si quieres enseñar más ramas)

Elige esta opción EN LUGAR de la rápida. Parte de main con solo README. Conserva la carpeta extraída como fuente. Crea cada rama desde main actualizado, copia los archivos indicados y realiza commit, push, PR y merge. No copies todo de golpe si eliges este camino.

| Rama | Archivos que copias | Resultado |
|---|---|---|
| `chore/ECOM-001-setup` | `.devcontainer/`, `.gitignore`, `.env.example`, `docs/`, `README.md` | Configuración y documentación inicial |
| `feature/ECOM-002-store` | `frontend/`, `backend/`, `database/`, `compose.yaml` | Aplicación funcional y tests locales; genera package-lock.json antes del commit |
| `chore/ECOM-003-ci` | `.github/workflows/ci.yml` | CI automático en PR |
| `chore/ECOM-004-delivery` | `.github/workflows/delivery.yml` | Publicación de imágenes (manual desde main) |

Los primeros dos PR no tendrán CI porque aún no se ha incorporado el workflow. Puedes usar la opción rápida si prefieres tener CI desde el primer PR. Para cada etapa:

```powershell
git switch main
git pull --ff-only origin main
git switch -c NOMBRE_DE_RAMA
# Copia los archivos de la etapa y ejecuta las validaciones cuando correspondan.
git add .
git diff --cached --stat
git commit -m "tipo: descripcion del cambio"
git push -u origin NOMBRE_DE_RAMA
# Crea PR en GitHub, revisa checks (si existen) e integra.
```

No abras PR para una rama que todavía no contiene commits distintos a main.

## 2. Demostración del error y la corrección

Con la aplicación y CI integrados en main:

```powershell
git switch main
git pull --ff-only origin main
git switch -c feature/ECOM-005-promo-carrito
```

Abre `frontend/src/cart.ts`. Cambia intencionalmente la función `totalCents` para sumar 100 centavos extra al resultado: sustituye el valor inicial `0` del `reduce` por `100`. El test de total detectará que 17800 se convirtió en 17900. No modifiques las pruebas para ocultar el error.

```powershell
git add frontend/src/cart.ts
git commit -m "feat: ECOM-005 experiment with cart total"
git push -u origin feature/ECOM-005-promo-carrito
```

Crea el PR hacia main. En Checks debe fallar Frontend tests and build y Docker integration queda omitido debido a `needs`. No integres el PR. Corrige la función volviendo a `0`, y agrega una mejora real: cambia el texto del botón en `frontend/src/App.tsx` de `+ Agregar al carrito` a `+ Añadir al carrito`. Así queda al menos un cambio real después de corregir el error.

```powershell
git add frontend/src/cart.ts frontend/src/App.tsx
git commit -m "fix: ECOM-005 correct cart total and improve button label"
git push
```

El mismo PR se vuelve a validar automáticamente; cuando esté verde, integra. El primer commit defectuoso permanecerá en el historial de la rama durante la revisión. Si usas squash, solo se integra el cambio final neto a main.

## 3. Protecciones empresariales

Cuando ya exista una ejecución de CI, en Settings -> Rules -> Rulesets (o Branches -> Branch protection) crea una regla sobre main. Exige Pull Request y los checks `Backend tests`, `Frontend tests and build` y `Docker integration` (elige exactamente los nombres que muestre GitHub). Mantén 0 aprobaciones requeridas mientras seas la única colaboradora. No actives restricciones que te bloqueen sin una vía autorizada de administración. Los controles disponibles dependen del plan y la visibilidad. Si trabajas en una empresa, las aprobaciones humanas y permisos separados son importantes.

## 4. Qué significa cada componente de Actions

| Elemento | Ejemplo real en el proyecto |
|---|---|
| Workflow | `.github/workflows/ci.yml` |
| Event | `pull_request` hacia main o `push` a main |
| Job | `backend-tests`, `frontend-tests`, `compose-smoke` |
| Runner | `ubuntu-latest`, VM temporal de GitHub |
| Step | Descargar código, instalar dependencias, probar y compilar |
| Action | `actions/checkout@v4`, `actions/setup-python@v5` |
| run | Comando `python -m pytest -v` o `npm test` |
| needs | Docker integration espera a los dos jobs anteriores |
| Artifact | `frontend-build`, archivos estáticos compilados |
| Secret | `GITHUB_TOKEN` automático para publicar imágenes |

## 5. Entrega (CD) sin contratar infraestructura

En GitHub -> Actions -> Build release images (CD delivery) -> Run workflow, elige main. El workflow prueba nuevamente el proyecto y publica dos imágenes en GitHub Container Registry (GHCR) con etiqueta del SHA del commit. La del frontend contiene el build estático servido con Nginx, la del backend contiene FastAPI. La red de despliegue debe resolver el servicio `backend` y configurar la conexión PostgreSQL; no se incluye infraestructura remota. El paquete puede quedar privado y la publicación depende de permisos de GitHub Packages. No tienes que crear un token manual: se utiliza `GITHUB_TOKEN` con `packages: write` si las políticas lo permiten. Esto es entrega continua (publicación de artefactos), no despliegue continuo real.

## 6. Dev Containers (opcional)

Desde VS Code abre la paleta `Ctrl+Shift+P` y elige `Dev Containers: Reopen in Container`. Verifica `node --version` y `python --version` en la terminal Linux. Puedes editar archivos desde ese entorno; para Compose usa una terminal de Windows con Docker Desktop. Para volver a Windows: `Dev Containers: Reopen Folder Locally`. No es necesario para ejecutar la tienda.

## 7. Guion de clase de una hora (17:00–18:00)

| Hora | Actividad |
|---|---|
| 17:00–17:10 | Diferenciar Git, GitHub, GitHub Flow y GitHub Actions |
| 17:10–17:20 | Mostrar la tienda y la arquitectura de Docker, Swagger y PostgreSQL |
| 17:20–17:35 | Explicar CI YAML, jobs paralelos, runner, steps y artifacts |
| 17:35–17:50 | Crear rama, romper el total, push, PR y revisar el error |
| 17:50–18:00 | Corregir, verificar el PR, explicar merge y CD |

Antes de la clase deja las imágenes descargadas, la tienda iniciada y el PR inicial integrado. La duración real de GitHub Actions depende de la cola y descargas; deja una ejecución previa disponible como referencia.

## 8. Problemas frecuentes

- `docker` no reconoce comando: abre una terminal nueva y comprueba Docker Desktop.
- Error de conexión al motor: inicia Docker Desktop.
- Error SSL de Git: conserva Schannel si ya funciona. No deshabilites la verificación SSL. Si npm o Docker tienen errores TLS por un proxy corporativo, solicita el certificado autorizado a TI; no uses `strict-ssl=false` ni `--trusted-host` como solución general.
- Puerto ocupado: cambia solo el puerto de host y abre la URL nueva.
- Sin cambios para PR: verifica que haya un commit nuevo en la rama.
- `package-lock.json`: si npm no puede descargar dependencias, revisa red/proxy. Cuando funcione, genera y versiona el lockfile para usar `npm ci`.
