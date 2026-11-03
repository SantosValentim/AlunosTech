import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api, getUser } from '../services/api'

/* Helpers de status */

/** Converte status interno (sem espaço) para texto na tela. */
function statusLabel(status) {
    const map = {
        Planejado: 'Planejado',
        EmAndamento: 'Em Andamento',
        Concluido: 'Concluído',
        Cancelado: 'Cancelado',
        Pendente: 'Pendente',
        Concluida: 'Concluída'
    }
    return map[status] || status || ''
}

/** Badge visual (classe CSS badge-{status}). */
function statusBadge(status) {
    const key = (status || '').toLowerCase().replace(/\s/g, '')
    return <span className={`badge badge-${key}`}>{statusLabel(status)}</span>
}

/* Página: detalhe do projeto + Kanban                                 */

/** Permissões:
- Admin / Gestor: editar projeto, criar tarefa, excluir tarefa, concluir projeto
- Responsável do projeto (qualquer cargo): excluir tarefa + concluir projeto
- Colaborador membro (mesmo sem ser responsável): ver detalhe + mudar status
das tarefas (Pendente / Em andamento / Concluir)
- Projeto "Concluido": trava alteração de tarefas até reabrir o status */
export default function ProjetoDetalhe() {
    // id da rota: /projetos/:id
    const { id } = useParams()

    // Dados do usuário logado (localStorage após login)
    const user = getUser()
    const role = user?.role || ''
    // Admin e Gestor gerenciam o projeto (editar, +tarefa)
    const canManage = role === 'Admin' || role === 'Gestor'

    /* Estado */
    const [projeto, setProjeto] = useState(null)
    const [tarefas, setTarefas] = useState([])
    const [equipe, setEquipe] = useState([]) // usuários da empresa (modal editar)
    const [loading, setLoading] = useState(true)
    const [erro, setErro] = useState('')

    // Visibilidade dos modais
    const [showTarefa, setShowTarefa] = useState(false)
    const [showEdit, setShowEdit] = useState(false)

    // Formulário: nova tarefa
    const [tarefaForm, setTarefaForm] = useState({
        titulo: '',
        descricao: '',
        prioridade: 2 // 1=Alta, 2=Média, 3=Baixa
    })

    // Formulário: editar projeto
    const [editForm, setEditForm] = useState({
        nome: '',
        descricao: '',
        dataInicio: '',
        dataFimPrevista: '',
        responsavelId: '',
        membroIds: [] // IDs dos colaboradores associados
    })

    /* Carga de dados */

    /** Busca projeto e tarefas em paralelo. Admin/Gestor também carrega a equipe da empresa (select de responsável/membros). */
    async function load() {
        setLoading(true)
        setErro('')
        try {
            const [p, t] = await Promise.all([
                api.getProjeto(id),
                api.getTarefas(id)
            ])

            // Sem acesso ou projeto inexistente
            if (!p) {
                setErro('Projeto não encontrado ou você não tem acesso.')
                setProjeto(null)
                setTarefas([])
                return
            }

            setProjeto(p)
            setTarefas(Array.isArray(t) ? t : [])

            if (canManage && p.clienteId) {
                try {
                    setEquipe(await api.getEquipe(p.clienteId))
                } catch {
                    setEquipe([])
                }
            }
        } catch (e) {
            setErro(e.message || 'Erro ao carregar o projeto.')
            setProjeto(null)
        } finally {
            setLoading(false)
        }
    }

    // Recarrega quando muda o :id da URL
    useEffect(() => {
        load()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id])

    // Atualização quase em tempo real: recarrega a cada 4s
    useEffect(() => {
        const timer = setInterval(() => {
            load()
        }, 4000)
        return () => clearInterval(timer)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id])

    /* Modal editar */

    /** Preenche o formulário com os dados atuais e abre o modal. */
    function openEdit() {
        if (!projeto) return
        setEditForm({
            nome: projeto.nome || '',
            descricao: projeto.descricao || '',
            dataInicio: projeto.dataInicio
                ? String(projeto.dataInicio).slice(0, 10)
                : '',
            dataFimPrevista: projeto.dataFimPrevista
                ? String(projeto.dataFimPrevista).slice(0, 10)
                : '',
            responsavelId: projeto.responsavelId ? String(projeto.responsavelId) : '',
            membroIds: Array.isArray(projeto.membroIds) ? [...projeto.membroIds] : []
        })
        setShowEdit(true)
    }

    /** Marca/desmarca membro na lista do formulário. */
    function toggleMembro(mid) {
        const n = Number(mid)
        setEditForm((f) => ({
            ...f,
            membroIds: f.membroIds.includes(n)
                ? f.membroIds.filter((x) => x !== n)
                : [...f.membroIds, n]
        }))
    }

    /** Salva edição do projeto (PUT). */
    async function handleEdit(e) {
        e.preventDefault()
        try {
            await api.updateProjeto(id, {
                nome: editForm.nome,
                descricao: editForm.descricao || null,
                dataInicio: editForm.dataInicio || null,
                dataFimPrevista: editForm.dataFimPrevista || null,
                responsavelId: editForm.responsavelId
                    ? Number(editForm.responsavelId)
                    : null,
                membroIds: editForm.membroIds
            })
            setShowEdit(false)
            load()
        } catch (err) {
            alert(err.message)
        }
    }

    /* Tarefas */

    /** Cria tarefa no projeto atual. */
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

    /** Altera status da tarefa: Pendente | EmAndamento | Concluida.
    Colaborador membro pode usar (não precisa ser o responsável do projeto). */
    async function setTarefaStatus(tarefaId, statusNovo) {
        const atual = tarefas.find((x) => x.id === tarefaId)
        try {
            await api.atualizarStatusTarefa(tarefaId, statusNovo, atual?.status)
            await load()
        } catch (err) {
            const msg = err.message || String(err)
            if (
                msg.includes('alterada por outro') ||
                msg.includes('CONFLITO') ||
                msg.includes('Atualize')
            ) {
                alert(msg + '\n\nA lista será atualizada agora.')
                await load()
            } else {
                alert(msg)
            }
        }
    }

    /** Exclui tarefa. Permitido na API: Admin, Gestor ou responsável do projeto. */
    async function excluirTarefa(tarefaId, titulo) {
        if (!confirm(`Excluir a tarefa "${titulo}"?`)) return
        try {
            await api.deleteTarefa(tarefaId)
            await load()
        } catch (err) {
            alert(err.message)
        }
    }

    /** Marca o projeto inteiro como concluído. */
    async function concluirProjeto() {
        if (!confirm('Marcar o projeto como concluído?')) return
        try {
            await api.updateProjetoStatus(id, 'Concluido')
            load()
        } catch (err) {
            alert(err.message)
        }
    }

    /* Loading / erro / vazio */
    if (loading) {
        return <div className="loading">Carregando projeto...</div>
    }

    if (erro) {
        return (
            <div className="error" style={{ padding: '1.5rem' }}>
                <p>{erro}</p>
                <Link to="/projetos">← Voltar aos projetos</Link>
            </div>
        )
    }

    if (!projeto) {
        return (
            <div className="empty" style={{ padding: '1.5rem' }}>
                <p>Projeto não encontrado.</p>
                <Link to="/projetos">← Voltar aos projetos</Link>
            </div>
        )
    }

    /* Permissões (UMA declaração, depois de ter projeto) */

    // Usuário logado é o responsável deste projeto?
    const isResponsavel =
        user?.id != null &&
        projeto.responsavelId != null &&
        Number(user.id) === Number(projeto.responsavelId)

    // Concluir o PROJETO: Admin/Gestor ou responsável
    const canChangeProjectStatus = canManage || isResponsavel

    // Excluir tarefa: Admin, Gestor ou responsável
    const canDeleteTask = canManage || isResponsavel

    // Projeto fechado → trava status/exclusão de tarefas
    const bloqueado =
        projeto.status === 'Concluido' || projeto.status === 'Concluído'

    // Qualquer membro com acesso à página pode mudar status de TAREFA
    const canChangeTaskStatus = !bloqueado

    // Colunas do Kanban
    const pendentes = tarefas.filter((t) => t.status === 'Pendente')
    const andamento = tarefas.filter((t) => t.status === 'EmAndamento')
    const concluidas = tarefas.filter((t) => t.status === 'Concluida')

    /** Card de uma tarefa no Kanban. Botões conforme status atual e permissões. */
    function renderCard(t) {
        return (
            <div key={t.id} className="kanban-card">
                <div className="title">{t.titulo}</div>
                <div className="meta">
                    {t.prioridadeDescricao || '—'} ·{' '}
                    {t.responsavelNome || 'Sem responsável'}
                </div>

                <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {/* Pendente -> Em andamento */}
                    {canChangeTaskStatus && t.status === 'Pendente' && (
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setTarefaStatus(t.id, 'EmAndamento')}
                        >
                            Em andamento
                        </button>
                    )}

                    {/* Em andamento OU Concluída -> voltar para Pendente */}
                    {canChangeTaskStatus &&
                        (t.status === 'EmAndamento' || t.status === 'Concluida') && (
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setTarefaStatus(t.id, 'Pendente')}
                            >
                                Pendente
                            </button>
                        )}

                    {/* Pendente ou Em andamento -> Concluir */}
                    {canChangeTaskStatus &&
                        (t.status === 'Pendente' || t.status === 'EmAndamento') && (
                            <button
                                type="button"
                                className="btn btn-success btn-sm"
                                onClick={() => setTarefaStatus(t.id, 'Concluida')}
                            >
                                Concluir
                            </button>
                        )}

                    {/* Excluir: Admin, Gestor ou responsável do projeto */}
                    {canDeleteTask && !bloqueado && (
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--danger, #ef4444)' }}
                            onClick={() => excluirTarefa(t.id, t.titulo)}
                        >
                            Excluir
                        </button>
                    )}
                </div>
            </div>
        )
    }

    /* UI principal */

    return (
        <>
            {/* Voltar à lista */}
            <div style={{ marginBottom: '0.5rem' }}>
                <Link
                    to="/projetos"
                    style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}
                >
                    ← Projetos
                </Link>
            </div>

            {/* Título + ações do projeto */}
            <div
                className="topbar"
                style={{ marginBottom: '1rem', alignItems: 'center' }}
            >
                <h1 style={{ margin: 0 }}>{projeto.nome}</h1>
                <div
                    style={{
                        display: 'flex',
                        gap: '0.5rem',
                        alignItems: 'center',
                        flexWrap: 'wrap'
                    }}
                >
                    {statusBadge(projeto.status)}

                    {/* Concluir projeto */}
                    {canChangeProjectStatus && !bloqueado && (
                        <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={concluirProjeto}
                        >
                            Concluir projeto
                        </button>
                    )}

                    {/* Editar / + Tarefa: só Admin e Gestor */}
                    {canManage && !bloqueado && (
                        <>
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={openEdit}
                            >
                                Editar
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => setShowTarefa(true)}
                            >
                                + Tarefa
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Resumo */}
            <div
                className="card"
                style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}
            >
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    Cliente:{' '}
                    <strong style={{ color: 'var(--text)' }}>
                        {projeto.clienteNome || '—'}
                    </strong>
                    {' · '}
                    Responsável:{' '}
                    <strong style={{ color: 'var(--text)' }}>
                        {projeto.responsavelNome || '—'}
                    </strong>
                </div>
                <div
                    style={{
                        color: 'var(--text-muted)',
                        fontSize: '0.85rem',
                        marginTop: 4
                    }}
                >
                    Tarefas: {projeto.tarefasConcluidas ?? 0}/
                    {projeto.totalTarefas ?? 0} concluídas
                </div>
                {projeto.descricao && (
                    <p style={{ marginTop: 8, fontSize: '0.95rem' }}>
                        {projeto.descricao}
                    </p>
                )}
            </div>

            {/* Kanban: 3 colunas */}
            <div className="kanban">
                <div className="kanban-col">
                    <h3>Pendente ({pendentes.length})</h3>
                    {pendentes.map(renderCard)}
                </div>
                <div className="kanban-col">
                    <h3>Em andamento ({andamento.length})</h3>
                    {andamento.map(renderCard)}
                </div>
                <div className="kanban-col">
                    <h3>Concluída ({concluidas.length})</h3>
                    {concluidas.map(renderCard)}
                </div>
            </div>

            {/* Modal: editar projeto */}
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
                                    onChange={(e) =>
                                        setEditForm({ ...editForm, nome: e.target.value })
                                    }
                                />
                            </div>
                            <div className="form-group">
                                <label>Descrição</label>
                                <textarea
                                    rows={3}
                                    value={editForm.descricao}
                                    onChange={(e) =>
                                        setEditForm({ ...editForm, descricao: e.target.value })
                                    }
                                />
                            </div>
                            <div className="form-group">
                                <label>Data início</label>
                                <input
                                    type="date"
                                    value={editForm.dataInicio}
                                    onChange={(e) =>
                                        setEditForm({ ...editForm, dataInicio: e.target.value })
                                    }
                                />
                            </div>
                            <div className="form-group">
                                <label>Data fim prevista</label>
                                <input
                                    type="date"
                                    value={editForm.dataFimPrevista}
                                    onChange={(e) =>
                                        setEditForm({
                                            ...editForm,
                                            dataFimPrevista: e.target.value
                                        })
                                    }
                                />
                            </div>
                            <div className="form-group">
                                <label>Responsável</label>
                                <select
                                    value={editForm.responsavelId}
                                    onChange={(e) =>
                                        setEditForm({
                                            ...editForm,
                                            responsavelId: e.target.value
                                        })
                                    }
                                >
                                    <option value="">—</option>
                                    {equipe.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.nome} ({u.role})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Colaboradores no projeto</label>
                                <div style={{ maxHeight: 160, overflowY: 'auto' }}>
                                    {equipe.map((u) => (
                                        <label
                                            key={u.id}
                                            style={{ display: 'block', marginBottom: 4 }}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={editForm.membroIds.includes(u.id)}
                                                onChange={() => toggleMembro(u.id)}
                                            />{' '}
                                            {u.nome} ({u.role})
                                        </label>
                                    ))}
                                </div>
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

            {/* Modal: nova tarefa */}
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
                                    onChange={(e) =>
                                        setTarefaForm({ ...tarefaForm, titulo: e.target.value })
                                    }
                                />
                            </div>
                            <div className="form-group">
                                <label>Descrição</label>
                                <textarea
                                    rows={3}
                                    value={tarefaForm.descricao}
                                    onChange={(e) =>
                                        setTarefaForm({
                                            ...tarefaForm,
                                            descricao: e.target.value
                                        })
                                    }
                                />
                            </div>
                            <div className="form-group">
                                <label>Prioridade</label>
                                <select
                                    value={tarefaForm.prioridade}
                                    onChange={(e) =>
                                        setTarefaForm({
                                            ...tarefaForm,
                                            prioridade: e.target.value
                                        })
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