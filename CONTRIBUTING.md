# Flujo de trabajo

Cómo trabajamos Santiago y Jerónimo en este repositorio. Es el mismo flujo de LUKA, con una guardia que revisa todo antes de subir.

## Empezar

Necesitas Git y Node 22.23.4 o superior.

```bash
git clone https://github.com/S3scobar/Minas-medellin.git minas-medellin
cd minas-medellin
npm install        # también activa los hooks de .githooks
npm run dev        # http://localhost:4321
```

Usa el correo privado de GitHub en tus commits (el repositorio es público). Está en GitHub → Settings → Emails:

```bash
git config user.name "Tu nombre"
git config user.email "ID+usuario@users.noreply.github.com"
```

## Ramas (Git Flow)

| Rama | Origen | Destino | Para qué |
|---|---|---|---|
| `main` | — | — | Solo versiones publicadas. Cada una lleva su etiqueta `vX.Y.Z`. |
| `develop` | `main` | — | Integración del trabajo terminado. |
| `feature/<nombre>` | `develop` | `develop` | Funcionalidad nueva o mejora. |
| `bugfix/<nombre>` | `develop` | `develop` | Error que no es urgente. |
| `release/X.Y.Z` | `develop` | `main` y `develop` | Preparar una versión: changelog y número. |
| `hotfix/X.Y.Z` | `main` | `main` y `develop` | Error crítico en producción. |

- Nunca se hace commit directo en `main` ni en `develop`: todo entra por pull request.
- Los nombres van en minúsculas y con guiones: `feature/buscador-carreras`.
- Las ramas viven pocos días y se borran al fusionarse.
- Los pull requests se fusionan con «Create a merge commit», para conservar la forma de cada rama.

## El día a día

```bash
git fetch origin
git switch -c feature/buscador-carreras origin/develop

# …trabajas…
git add src/pages/carreras.astro
git diff --staged                      # mira qué vas a guardar
git commit -m "feat(carreras): agregar buscador"

git push -u origin feature/buscador-carreras
```

Luego abre el pull request hacia `develop`. Cuando la CI esté en verde, lo fusionas.

## Commits (Conventional Commits)

```text
<tipo>(<alcance>): <resumen en infinitivo, máximo 72 caracteres>

<cuerpo opcional: qué cambia y, sobre todo, por qué>
```

Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
Alcances habituales: `inicio`, `carreras`, `rutas`, `herramientas`, `info`, `ui`, `nav`, `datos`, `repo`.

Un commit hace una sola cosa. No se mezclan cambios de formato con cambios de comportamiento.

## Lo que no se puede subir

`tools/revisar.mjs` lo revisa en tu equipo al hacer commit y push, y otra vez en la CI.

| No pasa | Ejemplo |
|---|---|
| Firmas de IA en commits o pull requests | `Co-Authored-By: Claude…`, «Generated with…», «Hecho con ChatGPT» |
| Commits cuyo autor es una IA | `noreply@anthropic.com` |
| Archivos sensibles | `.env`, llaves, certificados, credenciales, bases de datos |
| Secretos dentro del código | tokens de GitHub, llaves de API, contraseñas, llave de servicio de Supabase |
| Carpetas que se generan solas | `node_modules/`, `dist/`, `.vercel/` |
| Mensajes fuera de formato | `alpha web minas` |

Nombrar una herramienta sí se puede: `feat(convenios): agregar Kiro`.

Si algún día la web necesita variables de entorno, los valores van en Vercel y aquí solo se sube `.env.example` con nombres y valores de mentira.

## Si algo te bloquea

- **Firma de IA o formato:** `git commit` no guardó nada. Repítelo con el mensaje corregido. Si el commit ya existe y no lo has subido, usa `git commit --amend`.
- **Archivo sensible:** `git restore --staged <archivo>` lo saca del commit sin borrarlo de tu equipo.
- **Commit viejo de tu rama:** `git rebase -i origin/develop` y corrige ese commit antes de subir.
- **Estás en `main` o `develop`:** `git switch -c feature/nombre` se lleva tus cambios.
- **Falso positivo:** ajusta la regla en `tools/revisar.mjs` y agrega el caso en `tests/revisar.test.mjs`. No uses `--no-verify`: la CI lo va a detectar igual.

**Si un secreto alcanzó a subirse, cámbialo de inmediato** en el servicio que lo creó. Borrarlo del historial no basta: el repositorio es público y pudo quedar copiado.

## Publicar una versión

El número sigue SemVer. Mientras estemos en `0.x`, la web sigue en alfa.

- **MAJOR**: rediseño o cambio que obliga a la gente a usar la web de otra forma.
- **MINOR**: funcionalidad nueva.
- **PATCH**: corrección o dato actualizado.

```bash
git switch -c release/0.2.0 origin/develop
npm version 0.2.0 --no-git-tag-version
# en CHANGELOG.md, pasa «Sin publicar» a «[0.2.0] - AAAA-MM-DD»
git commit -am "chore(release): versión 0.2.0"
git push -u origin release/0.2.0
```

1. Pull request de `release/0.2.0` hacia `main`. Al fusionarlo, `version.yml` crea la etiqueta `v0.2.0` y su publicación con las notas del changelog, y Vercel despliega.
2. Pull request de `main` hacia `develop`, para que `develop` quede al día.

Un `hotfix/X.Y.Z` es igual, pero sale de `main`.

## CI/CD

| Qué | Cuándo | Qué hace |
|---|---|---|
| Firmas y secretos | cada pull request y push a `main` o `develop` | Revisa título, descripción y cada commit |
| Pruebas y build | cada pull request y push a `main` o `develop` | `npm test` y `npm run build` |
| Versión | push a `main` | Etiqueta y notas, si el número de versión es nuevo |
| Vercel | cada push | `main` va a producción; las demás ramas tienen vista previa |

Las reglas de `main` y `develop` están en `.github/ruleset.json`. Se activan una vez en GitHub → Settings → Rules → Rulesets → New ruleset → Import a ruleset.
