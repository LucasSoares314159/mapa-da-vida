import { redirect } from 'next/navigation'

// /diagnostico/[id] foi absorvido por /mapa/[id], que agora inclui o grafo
// interativo e o diagnóstico na mesma tela. Esta rota permanece para não
// quebrar links já publicados (e-mails, dashboard antigo).
type Props = {
  params: { id: string }
}

export default function DiagnosticoRedirect({ params }: Props) {
  redirect(`/mapa/${params.id}`)
}
