import Link from 'next/link'

// 404 global da plataforma. Antes não existia: as rotas internas sem
// not-found próprio (modulo/[id], habitos/[id], mapa/[id], diagnostico/[id])
// caíam no 404 genérico do Next. Fica sem a moldura do AuthLayout de propósito:
// esta página também atende quem cai numa URL errada sem sessão.
//
// Título no padrão do sistema (Satoshi 500 minúsculo via CSS), botão no
// padrão .btn-cta da LP (pílula, DM Sans 500).

export default function NaoEncontrado() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-mt-off-white px-6">
      <div className="w-full max-w-md text-center">
        <h1 className="text-titulo text-mt-green-dark">Página não encontrada</h1>
        <p className="mt-4 text-base leading-7 text-mt-muted">
          O endereço não existe ou mudou de lugar.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block min-h-11 rounded-full bg-mt-green px-10 py-[13px] text-base font-medium leading-tight text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mt-green-dark"
        >
          Voltar ao início
        </Link>
      </div>
    </main>
  )
}
