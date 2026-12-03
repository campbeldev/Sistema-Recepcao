import { IconIndicator, ShapeIndicator } from '@carbon/react'
import { estaAtrasado, type Lembrete } from './tipos'

// Pendente aguarda o dia (o losango roxo, como a reunião agendada), atrasado pede atenção
// (o amarelo de cuidado, não o vermelho de problema), feito é o verde de concluído e cancelado
// é o círculo vazio, como o que não vale mais.
export function SituacaoDoLembrete({ lembrete }: { lembrete: Lembrete }) {
  if (lembrete.cancelado) return <ShapeIndicator kind="draft" label="Cancelado" textSize={14} />
  if (lembrete.feito) return <IconIndicator kind="succeeded" label="Feito" size={16} />
  if (estaAtrasado(lembrete)) return <IconIndicator kind="caution-minor" label="Atrasado" size={16} />
  return <IconIndicator kind="undefined" label="Pendente" size={16} />
}
