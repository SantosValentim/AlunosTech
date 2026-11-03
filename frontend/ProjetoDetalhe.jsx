import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api, getUser } from '../services/api'

function statusLabel(status) {
  const map = {
    Planejado: 'Planejado',
    EmAndamento: 'Em Andamento',
    Concluido: 'Concluído',
    Cancelado: 'Cancelado',
    Pendente: 'Pendente',
    Concluida: 'Concluída'
  }
  return map[status] || status
}

function statusBadge(status) {
  const key = (status || '').toLowerCase().replace(/\s/g, '')
  return <span className={`badge badge-${key}`}>{statusLabel(status)}</span>
}

/** Detalhe do projeto + Kanban de tarefas.
 * Admin/Gestor: editar dados, status, membros; criar tarefas.
 * Colaborador: alterar status de tarefa (Em andamento / Concluir). */
export default function ProjetoDetalhe() {
  const { id } = useParams()
  const user = getUser()
  const canManage = user?.role === 'Admin' || user?.role === 'Gestor'
  // definido depois de carregar projeto; placeholder até load
  const projetoConcluido = (status) => status === 'Concluido'

  const [projeto, setProjeto] = useState(null)
  const [tarefas, setTarefas] = useState([])
  const [equipe, setEquipe] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')

  const [showTarefa, setShowTarefa] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [tarefaForm, setTarefaForm] = useState({ titulo: '', descricao: '', prioridade: 2 })
  const [editForm, setEditForm] = useState({
    nome: '',
    descricao: '',
    dataInicio: '',
    dataFimPrevista: '',
    responsavelId: '',
    membroIds: []
  })

  async function load() {
    setLoading(true)
    try {
      const [p, t] = await Promise.all([api.getProjeto(id), api.getTarefas(id)])
      setProjeto(p)
      setTarefas(t)
      if (canManage) {
        try {
          // Equipe da empresa do projeto (não a do token da plataforma)
          setEquipe(await api.getEquipe(p.clienteId))
        } catch {
          setEquipe([])
        }
      }
    } catch (e) {
      setErro(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  function openEdit() {
    if (!projeto) return
    setEditForm({
      nome: projeto.nome || '',
      descricao: projeto.descricao || '',
      dataInicio: projeto.dataInicio ? projeto.dataInicio.slice(0, 10) : '',
      dataFimPrevista: projeto.dataFimPrevista ? projeto.dataFimPrevista.slice(0, 10) : '',
      responsavelId: projeto.responsavelId ? String(projeto.responsavelId) : '',
      membroIds: projeto.membroIds || []
    })
    setShowEdit(true)
  }

  function toggleMembro(mid) {
    const n = Number(mid)
    setEditForm((f) => ({
      ...f,
      membroIds: f.membroIds.includes(n)
        ? f.membroIds.filter((x) => x !== n)
        : [...f.membroIds, n]
    }))
  }

  async function handleEdit(e) {
    e.preventDefault()
    try {
      await api.updateProjeto(id, {
        nome: editForm.nome,
        descricao: editForm.descricao || null,
        dataInicio: editForm.dataInicio || null,
        dataFimPrevista: editForm.dataFimPrevista || null,
        responsavelId: editForm.responsavelId ? Number(editForm.responsavelId) : null,
        membroIds: editForm.membroIds
      })
      setShowEdit(false)
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  async function handleCreateTarefa(e) {
    e.preventDefault()
    try {
      await api.createTarefa({
        projetoId: Number(id),
        titulo: tarefaForm.titulo,
        descricao: tarefaForm.descricao || null,
        prioridade: Number(tarefaForm.prioridade)
      })
      setShowTarefa(false)
      setTarefaForm({ titulo: '', descricao: '', prioridade: 2 })
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  async function setTarefaStatus(tarefaId, status) {
    try {
      await api.atualizarStatusTarefa(tarefaId, status)
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  async function concluirProjeto() {
    if (!confirm('Marcar o projeto como concluído?')) return
    try {
      await api.updateProjetoStatus(id, 'Concluido')
      load()
    } catch (err) {
      alert(err.message)
    }
  }

  if (loading) return <div className="loading">Carregando...</div>
  if (erro) return <div className="error">{erro}</div>
  if (!projeto) return <div className="empty">Projeto não encontrado.</div>

  const bloqueado = projetoConcluido(projeto.status)
  const pendentes = tarefas.filter((t) => t.status === 'Pendente')
  const andamento = tarefas.filter((t) => t.status === 'EmAndamento')
  const concluidas = tarefas.filter((t) => t.status === 'Concluida')

  // Responsável pode ser qualquer perfil da empresa
  const colaboradores = equipe.filter((u) => u.role === 'Colaborador')

  function renderCard(t) {
    return (
      <div key={t.id} className="kanban-card">
        <div className="title">{t.titulo}</div>
        <div className="meta">
          {t.prioridadeDescricao} · {t.responsavelNome || 'Sem responsável'}
        </div>
        {!bloqueado && (
          <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {t.status === 'Pendente' && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setTarefaStatus(t.id, 'EmAndamento')}
              >
                Em andamento
              </button>
            )}
            {(t.status === 'Pendente' || t.status === 'EmAndamento') && (
              <button
                className="btn btn-success btn-sm"
                onClick={() => setTarefaStatus(t.id, 'Concluida')}
              >
                Concluir
              </button>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <div style={{ marginBottom: '0.5rem' }}>
        <Link to="/projetos" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          ← Projetos
        </Link>
      </div>

      <div className="topbar" style={{ marginBottom: '1rem', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>{projeto.nome}</h1>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {statusBadge(projeto.status)}
          {canChangeStatus && !bloqueado && (
            <button className="btn btn-success btn-sm" onClick={concluirProjeto}>
              Concluir projeto
            </button>
          )}
          {canManage && !bloqueado && (
            <>
              <button className="btn btn-ghost btn-sm" onClick={openEdit}>
                Editar
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => setShowTarefa(true)}>
                + Tarefa
              </button>
            </>
          )}
        </div>
      </div>

      <div
        className="card"
        style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}
      >
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Cliente: <strong style={{ color: 'var(--text)' }}>{projeto.clienteNome}</strong>
          {' · '}
          Responsável:{' '}
          <strong style={{ color: 'var(--text)' }}>
            {projeto.responsavelNome || '—'}
          </strong>
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 4 }}>
          Tarefas: {projeto.tarefasConcluidas}/{projeto.totalTarefas} concluídas
        </div>
        {projeto.descricao && (
          <p style={{ marginTop: 8, fontSize: '0.95rem' }}>{projeto.descricao}</p>
        )}
      </div>

      <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>
        Quadro de tarefas (Kanban)
      </h2>
      <div className="kanban">
        <div className="kanban-col">
          <h3>Pendente ({pendentes.length})</h3>
          {pendentes.map(renderCard)}
        </div>
        <div className="kanban-col">
          <h3>Em Andamento ({andamento.length})</h3>
          {andamento.map(renderCard)}
        </div>
        <div className="kanban-col">
          <h3>Concluídas ({concluidas.length})</h3>
          {concluidas.map(renderCard)}
        </div>
      </div>

      {/* Modal editar projeto */}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Editar projeto</h2>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label>Nome *</label>
                <input
                  required
                  value={editForm.nome}
                  onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Descrição</label>
                <textarea
                  rows={3}
                  value={editForm.descricao}
                  onChange={(e) => setEditForm({ ...editForm, descricao: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Responsável</label>
                <select
                  value={editForm.responsavelId}
                  onChange={(e) =>
                    setEditForm({ ...editForm, responsavelId: e.target.value })
                  }
                >
                  <option value="">—</option>
                  {equipe.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nome} ({g.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Colaboradores associados</label>
                <div
                  style={{
                    maxHeight: 140,
                    overflowY: 'auto',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '0.5rem 0.75rem'
                  }}
                >
                  {colaboradores.length === 0 && (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      Nenhum colaborador nesta empresa.
                    </span>
                  )}
                  {colaboradores.map((c) => (
                    <label
                      key={c.id}
                      style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}
                    >
                      <input
                        type="checkbox"
                        checked={editForm.membroIds.includes(c.id)}
                        onChange={() => toggleMembro(c.id)}
                      />
                      {c.nome}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Data início</label>
                <input
                  type="date"
                  value={editForm.dataInicio}
                  onChange={(e) => setEditForm({ ...editForm, dataInicio: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Data fim prevista</label>
                <input
                  type="date"
                  value={editForm.dataFimPrevista}
                  onChange={(e) =>
                    setEditForm({ ...editForm, dataFimPrevista: e.target.value })
                  }
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowEdit(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal nova tarefa */}
      {showTarefa && (
        <div className="modal-overlay" onClick={() => setShowTarefa(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Nova tarefa</h2>
            <form onSubmit={handleCreateTarefa}>
              <div className="form-group">
                <label>Título *</label>
                <input
                  required
                  value={tarefaForm.titulo}
                  onChange={(e) => setTarefaForm({ ...tarefaForm, titulo: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Descrição</label>
                <textarea
                  rows={3}
                  value={tarefaForm.descricao}
                  onChange={(e) =>
                    setTarefaForm({ ...tarefaForm, descricao: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label>Prioridade</label>
                <select
                  value={tarefaForm.prioridade}
                  onChange={(e) =>
                    setTarefaForm({ ...tarefaForm, prioridade: e.target.value })
                  }
                >
                  <option value={1}>Alta</option>
                  <option value={2}>Média</option>
                  <option value={3}>Baixa</option>
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowTarefa(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
