import { useEffect, useState } from 'react'
import { api } from '../services/api'

export default function Dashboard() {
    const [data, setData] = useState(null)
    const [erro, setErro] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        api
            .getDashboard()
            .then(setData)
            .catch((e) => setErro(e.message))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <div className="loading">Carregando indicadores...</div>
    if (erro) return <div className="error">{erro}</div>

    return (
        <>
            <div className="topbar" style={{ marginBottom: '1.5rem' }}>
                <h1>Dashboard</h1>
            </div>

            <div className="cards">
                <div className="card">
                    <div className="label">Clientes ativos</div>
                    <div className="value">{data?.totalClientesAtivos ?? 0}</div>
                </div>
                <div className="card">
                    <div className="label">Projetos em andamento</div>
                    <div className="value">{data?.projetosEmAndamento ?? 0}</div>
                </div>
                <div className="card">
                    <div className="label">Tarefas abertas</div>
                    <div className="value">{data?.tarefasAbertas ?? 0}</div>
                </div>
                <div className="card">
                    <div className="label">Colaboradores ativos</div>
                    <div className="value">{data?.colaboradoresAtivos ?? 0}</div>
                </div>
            </div>

            <div className="card">
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Bem-vindo ao <strong>AlunosTech Hub</strong>. Use o menu para gerenciar
                    clientes, projetos e tarefas.
                </p>
            </div>
        </>
    )
}