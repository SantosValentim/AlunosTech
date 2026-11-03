import { useEffect, useState } from 'react'
import { api, getUser } from '../services/api'
import { maskCNPJ, maskPhone, onlyDigits } from '../utils/masks'

export default function Clientes() {
    const [clientes, setClientes] = useState([])
    const [loading, setLoading] = useState(true)
    const [erro, setErro] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [form, setForm] = useState({
        nome: '',
        cnpj: '',
        email: '',
        telefone: '',
        endereco: ''
    })
    const user = getUser()
    const canCreate = user?.role === 'Admin' || user?.role === 'Gestor'

    async function load() {
        setLoading(true)
        try {
            const data = await api.getClientes()
            setClientes(data)
        } catch (e) {
            setErro(e.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        load()
    }, [])

    async function handleCreate(e) {
        e.preventDefault()
        try {
            await api.createCliente({
                nome: form.nome,
                cnpj: onlyDigits(form.cnpj) || null,
                email: form.email || null,
                telefone: form.telefone || null,
                endereco: form.endereco || null
            })
            setShowModal(false)
            setForm({ nome: '', cnpj: '', email: '', telefone: '', endereco: '' })
            load()
        } catch (e) {
            alert(e.message || 'Erro ao salvar cliente')
        }
    }

    function formatCnpjDisplay(cnpj) {
        if (!cnpj) return '—'
        return maskCNPJ(cnpj)
    }

    return (
        <>
            <div className="topbar" style={{ marginBottom: '1.5rem' }}>
                <h1>Clientes</h1>
                {canCreate && (
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        + Novo cliente
                    </button>
                )}
            </div>

            {loading && <div className="loading">Carregando...</div>}
            {erro && <div className="error">{erro}</div>}

            {!loading && !erro && (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Nome</th>
                                <th>CNPJ</th>
                                <th>E-mail</th>
                                <th>Telefone</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {clientes.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="empty">
                                        Nenhum cliente cadastrado.
                                    </td>
                                </tr>
                            )}
                            {clientes.map((c) => (
                                <tr key={c.id}>
                                    <td>{c.nome}</td>
                                    <td>{formatCnpjDisplay(c.cnpj)}</td>
                                    <td>{c.email || '—'}</td>
                                    <td>{c.telefone || '—'}</td>
                                    <td>
                                        <span className={`badge ${c.ativo ? 'badge-concluido' : 'badge-cancelado'}`}>
                                            {c.ativo ? 'Ativo' : 'Inativo'}
                                        </span>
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
                        <h2>Novo cliente</h2>
                        <form onSubmit={handleCreate}>
                            <div className="form-group">
                                <label>Nome *</label>
                                <input
                                    required
                                    value={form.nome}
                                    onChange={(e) => setForm({ ...form, nome: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>CNPJ</label>
                                <input
                                    value={form.cnpj}
                                    onChange={(e) => setForm({ ...form, cnpj: maskCNPJ(e.target.value) })}
                                    placeholder="00.000.000/0000-00"
                                    inputMode="numeric"
                                />
                            </div>
                            <div className="form-group">
                                <label>E-mail</label>
                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Telefone</label>
                                <input
                                    value={form.telefone}
                                    onChange={(e) => setForm({ ...form, telefone: maskPhone(e.target.value) })}
                                    placeholder="(00) 00000-0000"
                                    inputMode="tel"
                                />
                            </div>
                            <div className="form-group">
                                <label>Endereço</label>
                                <input
                                    value={form.endereco}
                                    onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>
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