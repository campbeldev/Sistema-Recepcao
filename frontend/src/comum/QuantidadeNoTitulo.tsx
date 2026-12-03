import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * Põe " · N" ao lado do nome da tela, no título que a Casca desenha (ex.: "Contatos · 42").
 * A Casca só mostra o nome do item do menu; a quantidade entra no mesmo <h1>, sem mudar o menu.
 */
export function QuantidadeNoTitulo({ quantidade }: { quantidade?: number }) {
  const [titulo, setTitulo] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setTitulo(document.querySelector<HTMLElement>('.campbel-titulo h1'))
  }, [])

  if (!titulo || quantidade === undefined) return null
  return createPortal(<span> · {quantidade}</span>, titulo)
}
