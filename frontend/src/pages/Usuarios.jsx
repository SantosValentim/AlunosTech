import { useEffect, useState } from 'react'
import { api, getUser } from '../services/api'

/* Perfis possíveis no sistema */
const ROLES = ['Admin', 'Gestor', 'Colaborador']

/* Valores iniciais do formulário (criar conta). clienteId: '' = AlunosTech (plataforma); id = empresa cliente.
   gestorId: só usado quando o perfil é Colaborador. */
const emptyForm = {
    nome: '',
    email: '',
    senha: '',
    role: 'Colaborador',
    ativo: true,
    fotoPerfil: null,
    gestorId: '',
    clienteId: ''
}

/* Gestão de contas: acesso exclusivo do Admin.
   Multi-empresa:
   - Admin AlunosTech (sem clienteId na sessão): pode associar usuários a uma empresa cliente ou deixar em "AlunosTech (plataforma)".
   - Admin de empresa cliente: só cria/edita usuários da própria empresa (a API força o ClienteId do token).
   Também associa Colaborador -> Gestor (gestorId). */
export default function Usuarios() {
    const user = getUser()
    // Admin da plataforma não tem clienteId na sessão
    const isAdminPlataforma = user?.role === 'Admin' && !user?.clienteId

    const [lista, setLista] = useState([])
    const [clientes, setClientes] = useState([])
    const [loading, setLoading] = useState(true)
    const [erro, setErro] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [editId, setEditId] = useState(null) // null = criar, id = editar
    const [form, setForm] = useState(emptyForm)

    // Hooks sempre no topo, antes de qualquer return
    useEffect(() => {
        if (user?.role !== 'Admin') return

        let ativo = true
            ; (async () => {
                setLoading(true)
                try {
                    const data = await api.getUsuarios()
                    if (ativo) setLista(data)

                    // Lista de empresas só para Admin AlunosTech (select de associação)
                    if (isAdminPlataforma) {
                        try {
                            const c = await api.getClientes(true)
                            if (ativo) setClientes(c)
                        } catch {
                            if (ativo) setClientes([])
                        }
                    }
                } catch (e) {
                    if (ativo) setErro(e.message)
                } finally {
                    if (ativo) setLoading(false)
                }
            })()

        return () => {
            ativo = false
        }
    }, [user?.role, isAdminPlataforma])

    // Bloqueia a tela para quem não é Admin
    if (user?.role !== 'Admin') {
        return <div className="error">Acesso restrito a administradores.</div>
    }

    /* Abre o modal em modo criação */
    function openCreate() {
        setEditId(null)
        setForm(emptyForm)
        setShowModal(true)
    }

    /* Abre o modal em modo edição com os dados do usuário */
    function openEdit(u) {
        setEditId(u.id)
        setForm({
            nome: u.nome,
            email: u.email,
            senha: '',
            role: u.role,
            ativo: u.ativo,
            fotoPerfil: u.fotoPerfil || null,
            gestorId: u.gestorId ? String(u.gestorId) : '',
            clienteId: u.clienteId ? String(u.clienteId) : ''
        })
        setShowModal(true)
    }

    /* Converte arquivo de imagem em base64 para enviar na API. Limite ~500 KB. */
    function onFotoChange(e) {
        const file = e.target.files?.[0]
        if (!file) return
        if (file.size > 500000) {
            alert('Imagem muito grande (máx. ~500 KB).')
            return
        }
        const reader = new FileReader()
        reader.onload = () => setForm((f) => ({ ...f, fotoPerfil: reader.result }))
        reader.readAsDataURL(file)
    }

    /* Cria ou atualiza conforme editId */
    async function handleSubmit(e) {
        e.preventDefault()
        try {
            // Gestor só se aplica a Colaborador
            const gestorId =
                form.role === 'Colaborador' && form.gestorId
                    ? Number(form.gestorId)
                    : null

            // Empresa: só Admin AlunosTech envia, admin de empresa a API fixa pelo token
            const clienteId =
                isAdminPlataforma && form.clienteId
                    ? Number(form.clienteId)
                    : isAdminPlataforma
                        ? null
                        : undefined

            if (editId) {
                await api.updateUsuario(editId, {
                    nome: form.nome,
                    email: form.email,
                    role: form.role,
                    ativo: form.ativo,
                    novaSenha: form.senha || null,
                    fotoPerfil: form.fotoPerfil,
                    gestorId,
                    ...(isAdminPlataforma ? { clienteId: clienteId ?? null } : {})
                })
            } else {
                if (!form.senha || form.senha.length < 6) {
                    alert('Defina uma senha com no mínimo 6 caracteres.')
                    return
                }
                await api.createUsuario({
                    nome: form.nome,
                    email: form.email,
                    senha: form.senha,
                    role: form.role,
                    fotoPerfil: form.fotoPerfil,
                    gestorId,
                    ...(isAdminPlataforma ? { clienteId: clienteId ?? null } : {})
                })
            }

            setShowModal(false)
            setLista(await api.getUsuarios())
        } catch (err) {
            alert(err.message)
        }
    }

    /* Soft delete desativa a conta */
    async function handleDelete(id, nome) {
        if (!confirm(`Desativar a conta de "${nome}"?`)) return
        try {
            await api.deleteUsuario(id)
            setLista(await api.getUsuarios())
        } catch (err) {
            alert(err.message)
        }
    }

    return (
        <>
            <div className="topbar" style={{ marginBottom: '1.5rem' }}>
                <h1>Usuários</h1>
                <button className="btn btn-primary" onClick={openCreate}>
                    + Nova conta
                </button>
            </div>

            {loading && <div className="loading">Carregando...</div>}
            {erro && <div className="error">{erro}</div>}

            {!loading && !erro && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Foto</th>
                                <th>Nome</th>
                                <th>E-mail</th>
                                <th>Perfil</th>
                                <th>Empresa</th>
                                <th>Gestor</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {lista.length === 0 && (
                                <tr>
                                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                        Nenhum usuário nesta empresa.
                                    </td>
                                </tr>
                            )}
                            {lista.map((u) => (
                                <tr key={u.id}>
                                    <td>
                                        {u.fotoPerfil ? (
                                            <img src={u.fotoPerfil} alt="" className="avatar-sm" />
                                        ) : (
                                            <div className="avatar-sm avatar-placeholder">
                                                {(u.nome || '?').slice(0, 2).toUpperCase()}
                                            </div>
                                        )}
                                    </td>
                                    <td>{u.nome}</td>
                                    <td>{u.email}</td>
                                    <td>{u.role}</td>
                                    <td>{u.clienteNome || 'AlunosTech'}</td>
                                    <td>{u.gestorNome || '—'}</td>
                                    <td>
                                        <span
                                            className={`badge ${u.ativo ? 'badge-concluido' : 'badge-cancelado'}`}
                                        >
                                            {u.ativo ? 'Ativo' : 'Inativo'}
                                        </span>
                                    </td>
                                    <td style={{ display: 'flex', gap: '0.4rem' }}>
                                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(u)}>
                                            Editar
                                        </button>
                                        {u.ativo && (
                                            <button
                                                className="btn btn-ghost btn-sm"
                                                onClick={() => handleDelete(u.id, u.nome)}
                                            >
                                                Excluir
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h2>{editId ? 'Editar conta' : 'Nova conta'}</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group" style={{ textAlign: 'center' }}>
                                {form.fotoPerfil ? (
                                    <img src={form.fotoPerfil} alt="Foto" className="avatar-lg" />
                                ) : (
                                    <div className="avatar-lg avatar-placeholder">Foto</div>
                                )}
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={onFotoChange}
                                    style={{ marginTop: 8 }}
                                />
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
                                <label>E-mail *</label>
                                <input
                                    type="email"
                                    required
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                />
                            </div>

                            <div className="form-group">
                                <label>{editId ? 'Nova senha (opcional)' : 'Senha *'}</label>
                                <input
                                    type="password"
                                    value={form.senha}
                                    onChange={(e) => setForm({ ...form, senha: e.target.value })}
                                    required={!editId}
                                    minLength={editId ? undefined : 6}
                                />
                            </div>

                            <div className="form-group">
                                <label>Perfil</label>
                                <select
                                    value={form.role}
                                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                                >
                                    {ROLES.map((r) => (
                                        <option key={r} value={r}>
                                            {r}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Empresa: só Admin AlunosTech */}
                            {isAdminPlataforma && (
                                <div className="form-group">
                                    <label>Empresa</label>
                                    <select
                                        value={form.clienteId}
                                        onChange={(e) => setForm({ ...form, clienteId: e.target.value })}
                                    >
                                        <option value="">AlunosTech (plataforma)</option>
                                        {clientes.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.nome}
                                            </option>
                                        ))}
                                    </select>
                                    <small style={{ color: 'var(--text-muted)' }}>
                                        Associar Admin/Gestor a uma empresa cliente isola projetos e colaboradores.
                                    </small>
                                </div>
                            )}

                            {form.role === 'Colaborador' && (
                                <div className="form-group">
                                    <label>Gestor responsável</label>
                                    <select
                                        value={form.gestorId}
                                        onChange={(e) => setForm({ ...form, gestorId: e.target.value })}
                                    >
                                        <option value="">— Sem gestor —</option>
                                        {lista
                                            .filter((u) => u.role === 'Gestor' && u.ativo)
                                            .map((g) => (
                                                <option key={g.id} value={g.id}>
                                                    {g.nome}
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            )}

                            {editId && (
                                <div className="form-group">
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={form.ativo}
                                            onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                                        />{' '}
                                        Conta ativa
                                    </label>
                                </div>
                            )}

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