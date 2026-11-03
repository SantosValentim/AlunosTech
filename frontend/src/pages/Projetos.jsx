import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getUser } from '../services/api'

/* Status da API (value) e texto amigável (label) */
const STATUS_OPTIONS = [
    { value: 'Planejado', label: 'Planejado' },
    { value: 'EmAndamento', label: 'Em Andamento' },
    { value: 'Concluido', label: 'Concluído' },
    { value: 'Cancelado', label: 'Cancelado' }
]

function statusLabel(status) {
    const map = {
        Planejado: 'Planejado',
        EmAndamento: 'Em Andamento',
        Concluido: 'Concluído',
        Cancelado: 'Cancelado'
    }
    return map[status] || status
}

function statusBadge(status) {
    const key = (status || '').toLowerCase().replace(/\s/g, '')
    return <span className={`badge badge-${key}`}>{statusLabel(status)}</span>
}

const emptyForm = {
    clienteId: '',
    nome: '',
    descricao: '',
    dataInicio: '',
    dataFimPrevista: '',
    responsavelId: '', // qualquer perfil da empresa
    membroIds: []
}

/* Lista de projetos. Quem pode mudar o STATUS do projeto:
   Admin ou Gestor da empresa (canManage) e Responsável do projeto (qualquer cargo)
   Criação: cliente + responsável + colaboradores associados. */
export default function Projetos() {
    const user = getUser()
    const canManage = user?.role === 'Admin' || user?.role === 'Gestor'

    const [projetos, setProjetos] = useState([])
    const [clientes, setClientes] = useState([])
    const [equipe, setEquipe] = useState([])
    const [loading, setLoading] = useState(true)
    const [erro, setErro] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [form, setForm] = useState(emptyForm)

    async function load() {
        setLoading(true)
        setErro('')
        try {
            setProjetos(await api.getProjetos())
            if (canManage) {
                try {
                    setClientes(await api.getClientes(true).catch(() => []))
                } catch {
                    setClientes([])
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
    }, [])

    /* Equipe da empresa (GET /api/equipe?clienteId=) */
    async function loadEquipe(clienteId) {
        if (!clienteId) {
            setEquipe([])
            return
        }
        try {
            setEquipe(await api.getEquipe(clienteId))
        } catch {
            setEquipe([])
        }
    }

    function toggleMembro(id) {
        const n = Number(id)
        setForm((f) => ({
            ...f,
            membroIds: f.membroIds.includes(n)
                ? f.membroIds.filter((x) => x !== n)
                : [...f.membroIds, n]
        }))
    }

    async function handleCreate(e) {
        e.preventDefault()
        try {
            await api.createProjeto({
                clienteId: Number(form.clienteId),
                nome: form.nome,
                descricao: form.descricao || null,
                dataInicio: form.dataInicio || null,
                dataFimPrevista: form.dataFimPrevista || null,
                responsavelId: form.responsavelId ? Number(form.responsavelId) : null,
                membroIds: form.membroIds
            })
            setShowModal(false)
            setForm(emptyForm)
            setEquipe([])
            load()
        } catch (e) {
            alert(e.message)
        }
    }

    async function handleStatusChange(id, status) {
        try {
            await api.updateProjetoStatus(id, status)
            load()
        } catch (e) {
            alert(e.message || 'Erro ao atualizar status')
        }
    }

    const colaboradores = equipe.filter((u) => u.role === 'Colaborador')

    return (
        <>
            <div className="topbar" style={{ marginBottom: '1.5rem' }}>
                <h1>Projetos</h1>
                {canManage && (
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        + Novo projeto
                    </button>
                )}
            </div>

            {loading && <div className="loading">Carregando projetos...</div>}
            {erro && <div className="error">{erro}</div>}

            {!loading && !erro && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Nome</th>
                                <th>Cliente</th>
                                <th>Status</th>
                                <th>Responsável</th>
                                <th>Tarefas</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {projetos.length === 0 && (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                        Nenhum projeto cadastrado.
                                    </td>
                                </tr>
                            )}
                            {projetos.map((p) => {
                                // Admin/Gestor ou responsável (independente do cargo)
                                const canChangeStatus =
                                    canManage || (user?.id != null && p.responsavelId === user.id)

                                return (
                                    <tr key={p.id}>
                                        <td>
                                            <Link to={`/projetos/${p.id}`}>{p.nome}</Link>
                                        </td>
                                        <td>{p.clienteNome}</td>
                                        <td>
                                            {canChangeStatus ? (
                                                <select
                                                    className="status-select"
                                                    value={p.status}
                                                    onChange={(e) => handleStatusChange(p.id, e.target.value)}
                                                >
                                                    {STATUS_OPTIONS.map((s) => (
                                                        <option key={s.value} value={s.value}>
                                                            {s.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                statusBadge(p.status)
                                            )}
                                        </td>
                                        <td>{p.responsavelNome || '—'}</td>
                                        <td>
                                            {p.tarefasConcluidas}/{p.totalTarefas}
                                        </td>
                                        <td>
                                            <Link className="btn btn-ghost btn-sm" to={`/projetos/${p.id}`}>
                                                Detalhes
                                            </Link>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {showModal && canManage && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2>Novo projeto</h2>
                        <form onSubmit={handleCreate}>
                            <div className="form-group">
                                <label>Cliente *</label>
                                <select
                                    required
                                    value={form.clienteId}
                                    onChange={(e) => {
                                        const v = e.target.value
                                        setForm({ ...form, clienteId: v, responsavelId: '', membroIds: [] })
                                        loadEquipe(v)
                                    }}
                                >
                                    <option value="">Selecione...</option>
                                    {clientes.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.nome}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Nome *</label>
                                <input
                                    required
                                    value={form.nome}
                                    onChange={(e) => setForm({ ...form, nome: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label>Descrição</label>
                                <textarea
                                    rows={3}
                                    value={form.descricao}
                                    onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label>Responsável *</label>
                                <select
                                    required
                                    value={form.responsavelId}
                                    onChange={(e) => setForm({ ...form, responsavelId: e.target.value })}
                                >
                                    <option value="">Selecione...</option>
                                    {equipe.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.nome} ({u.role})
                                        </option>
                                    ))}
                                </select>
                                <small style={{ color: 'var(--text-muted)' }}>
                                    Qualquer cargo. O responsável pode alterar o status do projeto.
                                </small>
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
                                            Nenhum colaborador nesta empresa. Associe usuários em Usuários → Empresa.
                                        </span>
                                    )}
                                    {colaboradores.map((c) => (
                                        <label
                                            key={c.id}
                                            style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={form.membroIds.includes(c.id)}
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
                                    value={form.dataInicio}
                                    onChange={(e) => setForm({ ...form, dataInicio: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label>Data fim prevista</label>
                                <input
                                    type="date"
                                    value={form.dataFimPrevista}
                                    onChange={(e) => setForm({ ...form, dataFimPrevista: e.target.value })}
                                />
                            </div>

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => setShowModal(false)}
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