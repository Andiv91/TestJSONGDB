# Online GDB JSON Generator

Aplicativo web en Node.js y Express para generar archivos `.json` compatibles con ejercicios de Online GDB. Permite cargar archivos de codigo, escribir o importar el enunciado desde un `.txt`, ajustar el titulo final y descargar el JSON listo para importar.

## Requisitos

- Node.js 20 o superior
- npm 10 o superior

## Instalacion

Desde la carpeta del proyecto:

```powershell
npm install
```

## Ejecucion

Para iniciar la aplicacion:

```powershell
npm start
```

Luego abre:

```text
http://localhost:3000
```

Para desarrollo con reinicio automatico:

```powershell
npm run dev
```

## Uso

1. Sube uno o varios archivos de codigo.
2. Si subes varios archivos, selecciona cual sera la clase o archivo principal.
3. Opcionalmente importa un archivo `.txt` con el enunciado.
4. Revisa o edita el campo `Titulo de salida`.
5. Edita el enunciado si es necesario.
6. Presiona `Exportar JSON`.

El nombre del `.txt` se usa como sugerencia inicial para el titulo, pero el valor escrito en `Titulo de salida` siempre tiene prioridad al exportar.
Cuando hay varios archivos, el archivo marcado como principal queda primero dentro de `code_template`.

## Lenguajes soportados

La aplicacion detecta el lenguaje por extension:

| Extension | Lenguaje |
| --- | --- |
| `.java` | `java` |
| `.py` | `python` |
| `.js` | `javascript` |
| `.c` | `c` |
| `.cpp` | `cpp` |

Todos los archivos de codigo de un mismo ejercicio deben pertenecer al mismo lenguaje. Si se mezclan lenguajes o se sube una extension no soportada, la app muestra un error y no genera el JSON.

## Estructura del JSON

El archivo exportado conserva la estructura esperada por Online GDB:

- `version: 1`
- `assignment.title`
- `assignment.content`
- `assignment.language`
- `assignment.code_template`

`code_template` se guarda como un string JSON con un arreglo de archivos:

```json
[
  {
    "name": "Main.java",
    "content": "class Main {}",
    "readonly_ranges": []
  }
]
```

Los campos avanzados de evaluacion, testcases y configuracion del editor quedan con valores fijos para esta primera version.

## Pruebas

Para ejecutar el archivo de pruebas:

```powershell
npm test
```

Las pruebas validan deteccion de lenguaje, rechazo de extensiones no soportadas, bloqueo de lenguajes mezclados, prioridad del titulo manual y generacion del JSON de exportacion.
