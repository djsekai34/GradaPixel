import logoDark from "@/recursos/logo-oscuro.png"
import logoLight from "@/recursos/logo-claro.png"

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <>
      <img src={logoDark} alt="Grada Pixel" className={`hidden dark:block ${className}`} />
      <img src={logoLight} alt="Grada Pixel" className={`block dark:hidden ${className}`} />
    </>
  )
}