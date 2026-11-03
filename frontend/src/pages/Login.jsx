import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, saveSession, isAuthenticated } from '../services/api'

/** Colaborador /projetos, Admin/Gestor / */
export default function Login() {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [senha, setSenha] = useState('')
    const [erro, setErro] = useState('')
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!isAuthenticated()) return
        const u = JSON.parse(localStorage.getItem('user') || 'null')
        navigate(u?.role === 'Colaborador' ? '/projetos' : '/')
    }, [navigate])

    async function handleSubmit(e) {
        e.preventDefault()
        setErro('')
        setLoading(true)
        try {
            const data = await api.login(email, senha)
            saveSession(data)
            navigate(data.role === 'Colaborador' ? '/projetos' : '/')
        } catch (err) {
            setErro(err.message || 'Falha no login.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="login-page">
            <div className="login-box">
                <h1>AlunosTech Hub</h1>
                <p className="subtitle">Solução corporativa integrada</p>
                {erro && <div className="error">{erro}</div>}
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>E-mail</label>
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label>Senha</label>
                        <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
                    </div>
                    <div className="login-actions">
                        <button className="btn btn-primary btn-login" disabled={loading}>
                            {loading ? 'Entrando...' : 'Entrar'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}