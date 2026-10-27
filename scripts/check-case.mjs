import { execSync } from "node:child_process"
import { readFileSync } from "node:fs"
import path from "node:path"

// Nombres tal y como los tiene Git (es lo que verá Vercel)
const tracked = execSync("git ls-files src", { encoding: "utf8" })
  .split(/\r?\n/)
  .filter(Boolean)
const exact = new Set(tracked)
const lower = new Map(tracked.map((f) => [f.toLowerCase(), f]))

const EXT = ["", ".ts", ".tsx", ".d.ts", "/index.ts", "/index.tsx"]
const IMPORT = /(?:from\s+|import\s+|import\(\s*)["']([^"']+)["']/g

const renames = new Map() // nombre en Git -> nombres que piden los imports
let unknown = 0

for (const file of tracked.filter((f) => /\.(ts|tsx)$/.test(f))) {
  const code = readFileSync(file, "utf8")

  for (const match of code.matchAll(IMPORT)) {
    const spec = match[1]
    let base
    if (spec.startsWith("@/")) base = "src/" + spec.slice(2)
    else if (spec.startsWith(".")) base = path.posix.join(path.posix.dirname(file), spec)
    else continue // paquetes de npm

    const clean = path.posix.normalize(base.split("?")[0])
    if (EXT.some((e) => exact.has(clean + e))) continue

    let found = false
    for (const e of EXT) {
      const actual = lower.get((clean + e).toLowerCase())
      if (!actual) continue
      found = true
      const wanted = clean + e
      if (!renames.has(actual)) renames.set(actual, new Set())
      renames.get(actual).add(wanted)
      console.log(`✗ ${file}\n    importa «${spec}», pero en Git el archivo es «${actual}»`)
      break
    }

    if (!found && !/\.(css|svg|png|jpe?g|webp|ico)$/i.test(clean)) {
      unknown++
      console.log(`? ${file}\n    no encuentro «${spec}»`)
    }
  }
}

if (renames.size === 0 && unknown === 0) {
  console.log("✓ Todos los imports coinciden con los nombres de Git.")
} else {
  console.log("\n--- Comandos para arreglarlo (ejecútalos uno a uno) ---\n")
  for (const [actual, wantedSet] of renames) {
    const wanted = [...wantedSet]
    if (wanted.length > 1) {
      console.log(`⚠ «${actual}» se importa con varias mayúsculas distintas: ${wanted.join(" | ")}`)
      console.log("  Unifica esos imports antes de renombrar.\n")
      continue
    }
    console.log(`git mv "${actual}" "${actual}.tmp"`)
    console.log(`git mv "${actual}.tmp" "${wanted[0]}"\n`)
  }
}
