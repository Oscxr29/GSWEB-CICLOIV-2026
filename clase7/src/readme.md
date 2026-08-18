# Clase 7-9 — Servicio Express/TypeScript desplegado con NSSM

**Curso:** Gestión de Servidores Web
Contenedor Node.js + Express + TypeScript, desplegado como servicio de
Windows con NSSM (Clase 7), extendido con rutas dinámicas (Clase 8), y
reforzado con medidas de seguridad (Clase 9).

**Archivos requeridos para la entrega:**
- [`servidor.ts`](./servidor.ts) — código fuente
- [`servidor.js`](./servidor.js) — compilado

---

## Índice

1. [Parte 1 — Despliegue del servicio con NSSM (Clase 7)](#parte-1--despliegue-del-servicio-con-nssm-clase-7)
2. [Parte 2 — Rutas dinámicas y uso de NSSM en desarrollo (Clase 8)](#parte-2--rutas-dinámicas-y-uso-de-nssm-en-desarrollo-clase-8)
3. [Parte 3 — Buenas prácticas y seguridad (Clase 9)](#parte-3--buenas-prácticas-y-seguridad-clase-9)
4. [Notas técnicas e incidentes durante el proceso](#notas-técnicas-e-incidentes-durante-el-proceso)
5. [Estado final](#estado-final)

---

## Parte 1 — Despliegue del servicio con NSSM (Clase 7)

### Requisitos previos

- Node.js instalado (`node -v` responde)
- NSSM instalado y en el PATH (`nssm --version` responde)
- Proyecto compilado al menos una vez (`tsc`) para tener el `.js` listo

### Paso 1 — Copiar el proyecto a una ruta neutral

Se usa una carpeta fuera de `C:\Users\...` porque los permisos NTFS por
defecto de esa carpeta no dejan que una cuenta de servicio dedicada la lea:

```powershell
New-Item -ItemType Directory -Path C:\miapp -Force | Out-Null
robocopy "<ruta-del-proyecto>" "C:\miapp" /E /XD node_modules .git
Set-Location C:\miapp
npm ci
tsc
```

Verificar que `src\servidor.js` existe antes de continuar.

### Paso 2 — Crear la cuenta de servicio dedicada

Un servicio de Windows necesita una cuenta con credenciales reales para
poder "iniciar sesión como servicio" — sin contraseña, falla casi siempre
con `Error 1069 (logon failure)`:

```powershell
$clave = "<clave-segura>"
New-LocalUser -Name "appweb" `
  -Password (ConvertTo-SecureString $clave -AsPlainText -Force) `
  -PasswordNeverExpires `
  -UserMayNotChangePassword `
  -Description "Cuenta de servicio para el contenedor Node/Express"
```

No hace falta configurar manualmente el derecho "Iniciar sesión como
servicio" — el Administrador de Control de Servicios se lo concede solo a
la cuenta en cuanto se asocia al servicio en el Paso 4.

### Paso 3 — Dar permisos sobre la carpeta del proyecto

```powershell
icacls C:\miapp /grant "appweb:(OI)(CI)M" /T
```

`M` (Modify), no `RX`. Con solo lectura/ejecución, la cuenta de servicio no
puede crear el archivo de log del Paso 4, y NSSM falla al arrancar porque no
logra abrir el archivo para redirigir la salida.

### Paso 4 — Instalar el servicio con NSSM

```powershell
nssm install miapp "C:\Program Files\nodejs\node.exe" "C:\miapp\src\servidor.js"
nssm set miapp AppDirectory "C:\miapp"
nssm set miapp ObjectName ".\appweb" $clave
nssm set miapp Start SERVICE_AUTO_START
nssm set miapp AppStdout "C:\miapp\service.log"
nssm set miapp AppStderr "C:\miapp\service.log"
```

Verificar que quedó bien apuntado:

```powershell
nssm get miapp Application
nssm get miapp AppParameters
```

Debe decir exactamente `C:\Program Files\nodejs\node.exe` y la ruta al
`.js` compilado.

### Paso 5 — Arrancar y verificar

```powershell
nssm start miapp
Start-Sleep -Seconds 2
Get-Service miapp
Invoke-WebRequest http://localhost:3000 -UseBasicParsing | Select-Object -ExpandProperty Content
```

Confirmar que quien responde en el puerto es realmente el servicio (el PID
del servicio será el proceso **padre** del `node.exe` que escucha, no el
mismo PID — NSSM actúa como wrapper):

```powershell
Get-CimInstance Win32_Service -Filter "Name='miapp'" | Select-Object ProcessId
Get-CimInstance Win32_Process -Filter "ProcessId=<pid-de-node>" | Select-Object ParentProcessId
```

`ParentProcessId` debe coincidir con el `ProcessId` del servicio.

### Paso 6 — Ejercicio de verificación: detener y confirmar

```powershell
nssm stop miapp
Invoke-WebRequest http://localhost:3000 -UseBasicParsing
```

Esto debe fallar con **conexión rechazada** (no un 404) — la diferencia
entre "el contenedor responde pero no encuentra la ruta" y "no hay nadie
escuchando en ese puerto".

```powershell
nssm start miapp
Get-Service miapp
```

---

## Parte 2 — Rutas dinámicas y uso de NSSM en desarrollo (Clase 8)

### Rutas implementadas

| Ruta | Método | Descripción | Ejemplo |
|---|---|---|---|
| `/saludo` | GET | Saludo personalizado, lee `nombre` de la URL | `/saludo?nombre=Estudiante` |
| `/saludo` | POST | Mismo saludo, lee `nombre` del body JSON | `{ "nombre": "Estudiante" }` |
| `/info` | GET | Fecha del servidor y user-agent de quien pide | `/info` |
| `/cotizacion` | GET | Calcula IVA (13%) sobre un monto, con validación | `/cotizacion?monto=100` |
| `/factorial` | GET | Calcula el factorial de `n`, con validación | `/factorial?n=5` |

`/cotizacion` y `/factorial` rechazan valores inválidos (negativos o no
numéricos) con código **HTTP 400** antes de intentar calcular.

### Middleware necesario

```typescript
app.use(express.json());
```

Se agrega una sola vez, justo después de crear `app` y antes de cualquier
ruta — necesario para que Express pueda leer bodies JSON (usado por el
POST de `/saludo`).

### Cómo se usó NSSM aquí: ciclo de reinicio en desarrollo

A diferencia de la Parte 1 (donde NSSM se usó para **instalar** el servicio
desde cero), en esta parte el uso fue exclusivamente para **releer código
actualizado**. El ciclo, repetido cada vez que se agregó una ruta nueva:

```powershell
# 1. Editar servidor.ts

# 2. Recompilar TypeScript → JavaScript
tsc

# 3. Reiniciar el proceso para que cargue el .js nuevo
nssm restart miapp

# 4. Confirmar que el servicio quedó activo
Get-Service miapp
```

**Por qué hace falta el `restart` y no basta con recompilar:** Node.js carga
el `.js` en memoria al arrancar y no vuelve a leerlo del disco mientras el
proceso siga vivo. `tsc` actualiza el archivo en disco, pero el proceso que
ya está corriendo sigue usando la versión que cargó en memoria — sin el
`restart`, las pruebas devuelven comportamiento antiguo aunque el código ya
haya cambiado. `nssm restart` hace internamente un `stop` + `start`: mata
el proceso viejo y arranca uno nuevo que sí lee el `.js` recién compilado.

### Resultados de las pruebas

| Petición | Resultado |
|---|---|
| `GET /saludo?nombre=Estudiante` | `<h1>Hola, Estudiante!</h1>` ✅ |
| `POST /saludo` con `{"nombre":"Estudiante"}` | `<h1>Hola, Estudiante!</h1>` ✅ |
| `GET /info` | JSON con `fechaServidor` y `userAgent` ✅ |
| `GET /cotizacion?monto=100` | `{"montoOriginal":100,"iva":13,"total":112.99...}` ✅ |
| `GET /cotizacion?monto=-5` | HTTP 400, `{"error":"monto invalido"}` ✅ |
| `GET /factorial?n=5` | `{"n":5,"factorial":120}` ✅ |
| `GET /factorial?n=0` | `{"n":0,"factorial":1}` ✅ |
| `GET /factorial?n=-3` | HTTP 400, `{"error":"n invalido"}` ✅ |

Probado por dos vías: `Invoke-WebRequest` desde PowerShell, y la extensión
Thunder Client en VS Code (necesaria para el POST, ya que un navegador
normal no arma bodies JSON fácilmente).

---

## Notas técnicas e incidentes durante el proceso

### `nssm` no reconocido — PATH truncado por `setx`

Durante la instalación de NSSM, `nssm install`/`nssm set` fallaban con:
```
nssm : El término 'nssm' no se reconoce como nombre de un cmdlet...
```

**Diagnóstico:**
```powershell
Test-Path "<ruta>\nssm.exe"              # True — el ejecutable sí existía
$env:Path -split ';' | Select-String "nssm"   # vacío — el PATH nunca se actualizó
```

Se intentó corregir con `setx`, que mostró una advertencia que pasó
desapercibida en el momento:
```
ADVERTENCIA: los datos que se guardan se truncan a 1024 caracteres.
```

**Causa raíz:** `setx` tiene un límite duro de 1024 caracteres. El PATH del
sistema (con Node, VS Code, Git, y otras herramientas ya instaladas) medía
más de 1024 caracteres *antes* de agregar nada — cualquier `setx` sobre esa
variable la trunca sí o sí, arriesgando perder rutas ya existentes.

**Solución:** reemplazar `setx` por el método de `.NET`, que no tiene ese
límite:
```powershell
[Environment]::SetEnvironmentVariable("Path", "$env:Path;<ruta-de-nssm>", "Machine")
```

Esto toma el PATH completo que la sesión actual todavía tiene en memoria
(sin cortar) y lo guarda íntegro con la ruta nueva agregada. Confirmado con:
```powershell
[Environment]::GetEnvironmentVariable("Path", "Machine").Length
```
y una ventana de PowerShell **nueva** (los cambios de PATH del sistema no
aplican a ventanas ya abiertas).

**Lección:** nunca usar `setx` para editar el PATH del sistema sin saber de
antemano que el resultado queda bajo 1024 caracteres — en máquinas con
varias herramientas instaladas, es prácticamente garantizado que ya se
supera ese límite.

### Otros detalles menores

- **`total: 112.99999999999999` en vez de `113`**: representación en punto
  flotante binario, no un error de lógica — el mismo comportamiento que
  `0.1 + 0.2` en la mayoría de los lenguajes. Se puede redondear con
  `Math.round(monto * 1.13 * 100) / 100` si se prefiere una salida más
  limpia.
- **Validar antes de calcular** evita que un dato inválido (texto,
  negativo) produzca resultados absurdos o tumbe el proceso.

---

## Estado final

- [x] Servicio instalado con NSSM, cuenta dedicada, auto-arranque
- [x] Middleware `express.json()` agregado
- [x] Rutas base: `/saludo`, `/info`, `/cotizacion` — desplegadas y probadas
- [x] Ruta `/factorial` — desplegada y probada
- [x] Reto opcional: `/saludo` por POST — desplegado y probado
- [x] Servicio verificado corriendo con el código final (`Get-Service miapp` → `Running`)