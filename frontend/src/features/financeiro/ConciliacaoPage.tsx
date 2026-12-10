import { useMemo, useState } from 'react'

import { ListPageLayout } from '@/components/layout/ListPageLayout'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import {
  buildConciliacaoImportacao,
  parseExtratoCsv,
} from '@/lib/domain/conciliacao'
import { useMovimentosCaixa } from '@/lib/api/hooks/useMovimentosCaixa'
import {
  ignorarConciliacaoItem,
  registrarConciliacaoImportacao,
  vincularConciliacaoItem,
} from '@/lib/api/erpActions'
import { useErpStore } from '@/lib/persistence/useErpStore'
import { formatBrl } from '@/lib/format'

const defaultMap = {
  data: 'data',
  valor: 'valor',
  descricao: 'descricao',
}

export function ConciliacaoPage() {
  const store = useErpStore()
  const [map, setMap] = useState(defaultMap)
  const [motivoIgnorar, setMotivoIgnorar] = useState('Sem correspondencia')
  const [vinculoId, setVinculoId] = useState('')
  const [selectedItem, setSelectedItem] = useState<string | null>(null)

  const itens = useMemo(() => {
    return store.conciliacoes.flatMap((imp) =>
      imp.itens.map((item) => ({ ...item, arquivo: imp.nomeArquivo })),
    )
  }, [store.conciliacoes])

  const movimentos = useMovimentosCaixa({})

  const onFile = async (file: File | null) => {
    if (!file) return
    const text = await file.text()
    const linhas = parseExtratoCsv(text, map)
    const importacao = buildConciliacaoImportacao(file.name, linhas, movimentos)
    registrarConciliacaoImportacao(importacao)
  }

  return (
    <ListPageLayout
      scrollX
      title="Conciliacao bancaria"
      description="Importe o extrato CSV e vincule manualmente. Nenhum valor do sistema e alterado silenciosamente — apenas o status de conciliacao."
    >
      <Card className="mb-6 border-warning-subtle bg-warning-subtle/20 p-4 text-sm text-ink-primary">
        Vincular um item confirma que o extrato corresponde ao movimento existente. Ignorar exige
        motivo e mantem o lancamento interno inalterado.
      </Card>

      <div className="mb-6 grid gap-4 md:grid-cols-4">
        <Input
          label="Coluna data"
          value={map.data}
          onChange={(e) => setMap((m) => ({ ...m, data: e.target.value }))}
        />
        <Input
          label="Coluna valor"
          value={map.valor}
          onChange={(e) => setMap((m) => ({ ...m, valor: e.target.value }))}
        />
        <Input
          label="Coluna descricao"
          value={map.descricao}
          onChange={(e) => setMap((m) => ({ ...m, descricao: e.target.value }))}
        />
        <div className="flex items-end">
          <Input
            label="Arquivo CSV"
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => onFile(e.target.files?.[0] ?? null)}
          />
        </div>
      </div>

      {itens.length === 0 ? (
        <EmptyState
          title="Fila vazia"
          description="Importe um extrato para ver itens pendentes ou sugeridos."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-subtle">
              <TableHead>Extrato</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Descricao</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Movimento</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {itens.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="text-xs text-ink-tertiary">{item.arquivo}</TableCell>
                <TableCell>{item.dataExtrato}</TableCell>
                <TableCell>{item.descricaoExtrato}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBrl(item.valor)}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      item.status === 'vinculado'
                        ? 'success'
                        : item.status === 'ignorado'
                          ? 'neutral'
                          : 'warning'
                    }
                  >
                    {item.status}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {item.movimentoCaixaId ?? '—'}
                </TableCell>
                <TableCell className="space-x-2 text-right">
                  <Button
                    variant="ghost"
                    className="h-8"
                    onClick={() => setSelectedItem(item.id)}
                  >
                    Acoes
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {selectedItem ? (
        <Card className="mt-6 space-y-4 p-4">
          <h3 className="text-sm font-semibold">Vincular ou ignorar</h3>
          <Select
            label="Movimento"
            value={vinculoId}
            onChange={(e) => setVinculoId(e.target.value)}
            options={[
              { value: '', label: 'Selecione' },
              ...movimentos.map((m) => ({
                value: m.id,
                label: `${m.data} — ${m.descricao} (${m.id})`,
              })),
            ]}
          />
          <Button
            onClick={() => {
              if (selectedItem && vinculoId) {
                vincularConciliacaoItem(selectedItem, vinculoId)
                setSelectedItem(null)
              }
            }}
          >
            Confirmar vinculo
          </Button>
          <Input
            label="Motivo ignorar"
            value={motivoIgnorar}
            onChange={(e) => setMotivoIgnorar(e.target.value)}
          />
          <Button
            variant="secondary"
            onClick={() => {
              if (selectedItem) {
                ignorarConciliacaoItem(selectedItem, motivoIgnorar)
                setSelectedItem(null)
              }
            }}
          >
            Ignorar item
          </Button>
        </Card>
      ) : null}
    </ListPageLayout>
  )
}