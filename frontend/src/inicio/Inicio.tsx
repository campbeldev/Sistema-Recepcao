import { useCallback, useEffect, useState } from 'react'
import {
  DataTableSkeleton,
  InlineNotification,
  Link,
  Stack,
  Tile,
} from '@carbon/react'
import type { ReactNode } from 'react'
import { Confirmacao, SegundaLinha } from 'campbel-ui'
import { api, mensagemDe } from '../comum/api'
import { irPara } from '../comum/endereco'
import { VAZIO, emHora, emNumero, hojeNaApi } from '../comum/formato'
import { CartaoDaReuniao } from '../reunioes/CartaoDaReuniao'
import { SituacaoDaReuniao } from '../reunioes/SituacaoDaReuniao'
import { ehHoje, nomeDaSala, nomesDe, porHorario, type Reuniao } from '../reunioes/tipos'
import { SituacaoDoLembrete } from '../lembretes/SituacaoDoLembrete'
import { emAberto, horaDo, naOrdem, paraHoje, type Lembrete } from '../lembretes/tipos'
import './Inicio.css'

const COLUNAS = 5
const DIAS_DA_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

// O dia "aaaa-mm-dd" daqui a tantos dias.
function daquiA(dias: number): string {
  const hoje = new Date()
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias)
  return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`
}

// "45 min", "1 h" ou "2 h 15 min".
function emQuanto(minutos: number): string {
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  return resto ? `${horas} h ${resto} min` : `${horas} h`
}

// A hora de agora, que anda sozinha a cada minuto: a próxima reunião e o "começa em" acompanham.
function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const relogio = window.setInterval(() => setAgora(new Date()), 60_000)
    return () => window.clearInterval(relogio)
  }, [])
  return agora
}

// Os quatro números numa faixa só, logo abaixo do título.
function FaixaDeNumeros({ itens }: { itens: { valor: string; rotulo: string }[] }) {
  return (
    <div className="recepcao-faixa">
      {itens.map((item) => (
        <div key={item.rotulo}>
          <strong>{item.valor}</strong>
          <span>{item.rotulo}</span>
        </div>
      ))}
    </div>
  )
}

// Uma caixa branca com o título à esquerda e a contagem à direita, como as do layout escolhido.
function Bloco({ titulo, contagem, children }: { titulo: string; contagem: string; children: ReactNode }) {
  return (
    <section className="recepcao-bloco">
      <div className="recepcao-bloco__topo">
        <h3>{titulo}</h3>
        <span>{contagem}</span>
      </div>
      {children}
    </section>
  )
}

// As reuniões de hoje em mosaico, à esquerda do "Hoje": a próxima numa folha grande de lateral preta,
// na largura toda; as outras que ainda vão acontecer, duas por linha embaixo dela.
function Mosaico({ proxima, outras, agora }: { proxima?: Reuniao; outras: Reuniao[]; agora: Date }) {
  const quantas = (proxima ? 1 : 0) + outras.length
  return (
    <Bloco titulo="Reuniões de hoje" contagem={quantas === 1 ? '1 ainda vai acontecer' : `${quantas} ainda vão acontecer`}>
      <div className="recepcao-corpo">
        {!proxima ? (
          <Tile>Nenhuma reunião agendada para o resto de hoje.</Tile>
        ) : (
          <div className="recepcao-mosaico">
            <CartaoDaReuniao
              reuniao={proxima}
              className="recepcao-mosaico__destaque"
              aviso={`Próxima · começa em ${emQuanto(
                Math.max(0, Math.ceil((new Date(proxima.datahoraReuniao).getTime() - agora.getTime()) / 60_000)),
              )}`}
            />
            {outras.map((reuniao) => (
              <CartaoDaReuniao key={reuniao.id} reuniao={reuniao} />
            ))}
          </div>
        )}
      </div>
    </Bloco>
  )
}

// Todas as agendadas de amanhã em diante, agrupadas por dia.
function ProximosDias({ reunioes }: { reunioes: Reuniao[] }) {
  const porDia = new Map<string, Reuniao[]>()
  reunioes.forEach((reuniao) => {
    const dia = reuniao.datahoraReuniao.slice(0, 10)
    porDia.set(dia, [...(porDia.get(dia) ?? []), reuniao])
  })

  return (
    <Bloco titulo="Próximas reuniões" contagem={`${reunioes.length} agendadas`}>
      <div className="recepcao-corpo">
        {reunioes.length === 0 && <p>Nenhuma reunião agendada daqui para a frente.</p>}
        {[...porDia.entries()].map(([dia, doDia]) => {
          const [ano, mes, numero] = dia.split('-').map(Number)
          const semana = DIAS_DA_SEMANA[new Date(ano, mes - 1, numero).getDay()]
          return (
            <div key={dia} className="recepcao-dia">
              <h4>
                {semana}, {dia.slice(8, 10)}/{dia.slice(5, 7)}
              </h4>
              {doDia.map((reuniao) => (
                <div
                  key={reuniao.id}
                  className="recepcao-dia__item"
                  role="link"
                  tabIndex={0}
                  title="Ver reunião"
                  onClick={() => irPara(`/reunioes?ver=${reuniao.id}`)}
                  onKeyDown={(evento) => {
                    if (evento.key === 'Enter' || evento.key === ' ') {
                      evento.preventDefault()
                      irPara(`/reunioes?ver=${reuniao.id}`)
                    }
                  }}
                >
                  <span className="recepcao-dia__hora">{emHora(reuniao.datahoraReuniao)}</span>
                  <span>
                    {reuniao.titulo}
                    <SegundaLinha>
                      {[nomeDaSala(reuniao.sala), nomesDe(reuniao.anfitrioes)].filter(Boolean).join(' · ')}
                    </SegundaLinha>
                  </span>
                  <SituacaoDaReuniao valor={reuniao.status} />
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </Bloco>
  )
}

// O dia de um lembrete de outro dia: "25/11", em vermelho quando já passou.
function DiaDoLembrete({ lembrete }: { lembrete: Lembrete }) {
  const atrasado = lembrete.dia < hojeNaApi()
  return (
    <span className={`recepcao-lembretes__dia${atrasado ? ' recepcao-lembretes__dia--atrasado' : ''}`}>
      {lembrete.dia.slice(8, 10)}/{lembrete.dia.slice(5, 7)}
    </span>
  )
}

// A coluna da direita do "Hoje" (opção C, cor Q, escolhidas em 2026-12-03): os lembretes de hoje
// em cartões lilás-acinzentados, com a hora grande. O próximo leva o aviso "Próximo · em X".
function LembretesDeHoje({
  lembretes,
  agora,
  aoConcluir,
}: {
  lembretes: Lembrete[]
  agora: Date
  aoConcluir: (lembrete: Lembrete) => void
}) {
  const minutosDeAgora = agora.getHours() * 60 + agora.getMinutes()
  const minutosDo = (lembrete: Lembrete) => {
    const hora = horaDo(lembrete)
    return hora ? Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5)) : null
  }
  // Com hora primeiro, na ordem do dia; os de "Dia todo" no fim.
  const naOrdemDoDia = [...lembretes].sort((a, b) => (minutosDo(a) ?? 24 * 60) - (minutosDo(b) ?? 24 * 60))
  const proximo = naOrdemDoDia.find((lembrete) => (minutosDo(lembrete) ?? -1) >= minutosDeAgora)

  return (
    <Bloco titulo="Lembretes de hoje" contagem={lembretes.length === 1 ? '1 por fazer' : `${lembretes.length} por fazer`}>
      <div className="recepcao-corpo">
        {lembretes.length === 0 && <Tile>Nenhum lembrete para hoje.</Tile>}
        {naOrdemDoDia.map((lembrete) => {
          const hora = horaDo(lembrete)
          const minutos = minutosDo(lembrete)
          return (
            <div key={lembrete.id} className="recepcao-lembrete">
              <div className="recepcao-lembrete__lateral">
                {hora ? (
                  <span className="recepcao-lembrete__hora">{hora}</span>
                ) : (
                  <span className="recepcao-lembrete__dia-todo">Dia todo</span>
                )}
              </div>
              <Stack gap={3} className="recepcao-lembrete__miolo">
                {lembrete === proximo && minutos !== null && (
                  <span className="recepcao-folha__aviso">Próximo · em {emQuanto(minutos - minutosDeAgora)}</span>
                )}
                <strong>{lembrete.descricao}</strong>
                {lembrete.paraQuem && <SegundaLinha>Para {lembrete.paraQuem}</SegundaLinha>}
                <Link
                  href="#/lembretes"
                  onClick={(evento) => {
                    evento.preventDefault()
                    aoConcluir(lembrete)
                  }}
                >
                  Marcar como feito
                </Link>
              </Stack>
            </div>
          )
        })}
      </div>
    </Bloco>
  )
}

// Os lembretes que não são de hoje: os atrasados (data em vermelho) e os dos próximos dias.
function OutrosLembretes({ lembretes }: { lembretes: Lembrete[] }) {
  return (
    <Bloco titulo="Outros lembretes" contagem={lembretes.length === 1 ? '1 pendente' : `${lembretes.length} pendentes`}>
      {lembretes.length === 0 && (
        <div className="recepcao-corpo">
          <p>Nenhum lembrete pendente para outros dias.</p>
        </div>
      )}
      {lembretes.map((lembrete) => (
        <button
          key={lembrete.id}
          type="button"
          className="recepcao-lembretes__linha"
          title="Ver lembretes"
          onClick={() => irPara('/lembretes')}
        >
          <DiaDoLembrete lembrete={lembrete} />
          <span>
            {lembrete.descricao}
            {lembrete.paraQuem && <SegundaLinha>Para {lembrete.paraQuem}</SegundaLinha>}
          </span>
          <SituacaoDoLembrete lembrete={lembrete} />
        </button>
      ))}
    </Bloco>
  )
}

export function Inicio() {
  const [reunioes, setReunioes] = useState<Reuniao[]>()
  const [lembretes, setLembretes] = useState<Lembrete[]>()
  const [falha, setFalha] = useState<string>()
  const [aviso, setAviso] = useState<string>()
  const [falhaDoLembrete, setFalhaDoLembrete] = useState<string>()
  const agora = useAgora()

  const carregarLembretes = useCallback(() => {
    api
      .ler<Lembrete[]>('/api/lembretes')
      .then(setLembretes)
      .catch(() => setLembretes([]))
  }, [])

  useEffect(() => {
    api
      .ler<Reuniao[]>('/reunioes')
      .then(setReunioes)
      .catch((erro) => setFalha(mensagemDe(erro)))
    carregarLembretes()
  }, [carregarLembretes])

  async function concluir(lembrete: Lembrete) {
    try {
      await api.gravar(`/api/lembretes/${lembrete.id}/concluir`)
      setAviso('Lembrete marcado como feito.')
    } catch (erro) {
      setAviso(undefined)
      setFalhaDoLembrete(mensagemDe(erro))
    }
    carregarLembretes()
  }

  if (falha) {
    return (
      <InlineNotification kind="error" title="Não foi possível carregar as reuniões." subtitle={falha} hideCloseButton />
    )
  }

  const naoCanceladas = (reunioes ?? []).filter((reuniao) => reuniao.status !== 'CANCELADA')
  const deHoje = naoCanceladas.filter(ehHoje).sort(porHorario)
  // Todas as de amanhã em diante, sem limite de dias.
  const amanha = daquiA(1)
  const proximas = naoCanceladas
    .filter((reuniao) => reuniao.datahoraReuniao.slice(0, 10) >= amanha)
    .sort(porHorario)
  const agendadas = naoCanceladas.filter(
    (reuniao) => reuniao.status === 'AGENDADA' && reuniao.datahoraReuniao.slice(0, 10) >= hojeNaApi(),
  )
  const lembretesDeHoje = (lembretes ?? []).filter(paraHoje)
  const hoje = hojeNaApi()
  const pendentesDeHoje = (lembretes ?? []).filter((lembrete) => emAberto(lembrete) && lembrete.dia === hoje)
  const pendentesDeOutrosDias = (lembretes ?? [])
    .filter((lembrete) => emAberto(lembrete) && lembrete.dia !== hoje)
    .sort(naOrdem)

  // No mosaico e nas próximas reuniões só entram as que ainda vão acontecer: sem canceladas nem realizadas.
  const [proxima, ...outrasDeHoje] = deHoje.filter(
    (reuniao) => reuniao.status === 'AGENDADA' && new Date(reuniao.datahoraReuniao) >= agora,
  )
  const agendadasProximas = proximas.filter((reuniao) => reuniao.status === 'AGENDADA')

  return (
    <Stack gap={5} className="recepcao-inicio">
      {aviso && <Confirmacao texto={aviso} aoFechar={() => setAviso(undefined)} />}
      {falhaDoLembrete && (
        <InlineNotification
          kind="error"
          title="O lembrete não foi marcado como feito."
          subtitle={falhaDoLembrete}
          onCloseButtonClick={() => setFalhaDoLembrete(undefined)}
        />
      )}
      <FaixaDeNumeros
        itens={[
          { valor: reunioes ? emNumero(deHoje.length) : VAZIO, rotulo: 'hoje' },
          { valor: reunioes ? emNumero(proximas.length) : VAZIO, rotulo: 'próximas reuniões' },
          { valor: reunioes ? emNumero(agendadas.length) : VAZIO, rotulo: 'agendadas' },
          { valor: lembretes ? emNumero(lembretesDeHoje.length) : VAZIO, rotulo: 'lembretes para hoje' },
        ]}
      />

      {!reunioes || !lembretes ? (
        <DataTableSkeleton columnCount={COLUNAS} rowCount={3} showHeader={false} showToolbar={false} />
      ) : (
        <>
          <div className="recepcao-hoje">
            <Mosaico proxima={proxima} outras={outrasDeHoje} agora={agora} />
            <LembretesDeHoje lembretes={pendentesDeHoje} agora={agora} aoConcluir={concluir} />
          </div>
          <div className="recepcao-meio-a-meio">
            <ProximosDias reunioes={agendadasProximas} />
            <OutrosLembretes lembretes={pendentesDeOutrosDias} />
          </div>
        </>
      )}
    </Stack>
  )
}
