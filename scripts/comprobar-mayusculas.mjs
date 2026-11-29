import { execSync } from "node:child_process"
import { readFileSync } from "node:fs"
import path from "node:path"

// Nombres tal y como los tiene Git (es lo que verá Vercel)
const rastreado = execSync("git ls-files src", { encoding: "utf8" })
  .split(/\r?\n/)
  .filter(Boolean)
const exacto = new Set(rastreado)
const minuscula = new Map(rastreado.map((f) => [f.toLowerCase(), f]))

const EXT = ["", ".ts", ".tsx", ".d.ts", "/index.ts", "/index.tsx"]
const IMPORTACION = /(?:from\s+|import\s+|import\(\s*)["']([^"']+)["']/g

const renombrados = new Map() // nombre en Git -> nombres que piden los imports
let desconocido = 0

for (const archivo of rastreado.filter((f) => /\.(ts|tsx)$/.test(f))) {
  const codigo = readFileSync(archivo, "utf8")

  for (const coincide of codigo.matchAll(IMPORTACION)) {
    const especificador = coincide[1]
    let base
    if (especificador.startsWith("@/")) base = "src/" + especificador.slice(2)
    else if (especificador.startsWith(".")) base = path.posix.join(path.posix.dirname(archivo), especificador)
    else continue // paquetes de npm

    const limpiar = path.posix.normalize(base.split("?")[0])
    if (EXT.some((e) => exacto.has(limpiar + e))) continue

    let encontrado = false
    for (const e of EXT) {
      const real = minuscula.get((limpiar + e).toLowerCase())
      if (!real) continue
      encontrado = true
      const deseado = limpiar + e
      if (!renombrados.has(real)) renombrados.set(real, new Set())
      renombrados.get(real).add(deseado)
      console.log(`✗ ${archivo}\n    importa «${especificador}», pero en Git el archivo es «${real}»`)
      break
    }

    if (!encontrado && !/\.(css|svg|png|jpe?g|webp|ico)$/i.test(limpiar)) {
      desconocido++
      console.log(`? ${archivo}\n    no encuentro «${especificador}»`)
    }
  }
}

if (renombrados.size === 0 && desconocido === 0) {
  console.log("✓ Todos los imports coinciden con los nombres de Git.")
} else {
  console.log("\n--- Comandos para arreglarlo (ejecútalos uno a uno) ---\n")
  for (const [real, conjuntoDeseado] of renombrados) {
    const deseado = [...conjuntoDeseado]
    if (deseado.length > 1) {
      console.log(`⚠ «${real}» se importa con varias mayúsculas distintas: ${deseado.join(" | ")}`)
      console.log("  Unifica esos imports antes de renombrar.\n")
      continue
    }
    console.log(`git mv "${real}" "${real}.tmp"`)
    console.log(`git mv "${real}.tmp" "${deseado[0]}"\n`)
  }
}
