import { useState, type FormEvent } from 'react'
import { Button, Column, Form, Grid, InlineNotification, Modal, Stack } from '@carbon/react'
import { Acoes } from 'campbel-ui'
import { api, mensagemDe } from '../comum/api'
import { quandoDo, type Lembrete } from './tipos'

type Props = {
  lembrete: Lembrete | null
  aoFechar: () => void
  aoCancelar: (lembrete: Lembrete) => void
}

// Cancelar não apaga: o lembrete fica na lista como Cancelado e pode ser reaberto.
export function CancelamentoDeLembrete({ lembrete, aoFechar, aoCancelar }: Props) {
  const [recusa, setRecusa] = useState<string>()
  const [enviando, setEnviando] = useState(false)

  if (!lembrete) return null

  function fechar() {
    setRecusa(undefined)
    aoFechar()
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setRecusa(undefined)
    try {
      await api.gravar(`/api/lembretes/${lembrete!.id}/cancelar`)
      aoCancelar(lembrete!)
    } catch (erro) {
      setRecusa(mensagemDe(erro))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      open
      onRequestClose={fechar}
      modalLabel={[quandoDo(lembrete), lembrete.paraQuem && `Para ${lembrete.paraQuem}`].filter(Boolean).join(' · ')}
      modalHeading={`Cancelar o lembrete "${lembrete.descricao}"`}
      closeButtonLabel="Fechar"
      passiveModal
      size="md"
    >
      <Form autoComplete="off" onSubmit={enviar}>
        <Stack gap={5}>
          {recusa && (
            <Grid>
              <Column sm={4} md={8} lg={16}>
                <InlineNotification kind="error" title="O cancelamento foi recusado." subtitle={recusa} hideCloseButton />
              </Column>
            </Grid>
          )}
          <Grid>
            <Column sm={4} md={8} lg={16}>
              <p>
                O lembrete sai do Início, do sino e do resumo do dia. Ele continua na lista, no filtro Cancelados, e dá
                para reabrir depois.
              </p>
            </Column>
          </Grid>
          <Grid>
            <Column sm={4} md={8} lg={16}>
              <Acoes>
                <Button kind="secondary" size="md" data-modal-primary-focus onClick={fechar}>
                  Voltar
                </Button>
                <Button type="submit" size="md" disabled={enviando}>
                  {enviando ? 'Cancelando…' : 'Cancelar lembrete'}
                </Button>
              </Acoes>
            </Column>
          </Grid>
        </Stack>
      </Form>
    </Modal>
  )
}
