import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'

export default function AlterarSenha() {
    const [senhaAtual, setSenhaAtual] = useState('')
    const [novaSenha, setNovaSenha] = useState('')
    const [confirmar, setConfirmar] = useState('')
    const [msg, setMsg] = useState('')
    const [erro, setErro] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e) {
        e.preventDefault()
        setErro('')
        setMsg('')

        if (novaSenha.length < 6) {
            setErro('A nova senha deve ter no mínimo 6 caracteres.')
            return
        }
        if (novaSenha !== confirmar) {
            setErro('A confirmação não confere com a nova senha.')
            return
        }

        setLoading(true)
        try {
            await api.alterarSenha(senhaAtual, novaSenha)
            setMsg('Senha alterada com sucesso.')
            setSenhaAtual('')
            setNovaSenha('')
            setConfirmar('')
        } catch (err) {
            setErro(err.message || 'Não foi possível alterar a senha.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <div className="topbar" style={{ marginBottom: '1.5rem' }}>
                <h1>Alterar senha</h1>
            </div>

            <div className="card" style={{ maxWidth: 420 }}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                    Informe a senha atual e a nova senha.
                </p>

                {erro && <div className="error" style={{ marginBottom: '1rem' }}>{erro}</div>}
                {msg && (
                    <div
                        style={{
                            background: 'rgba(34,197,94,0.15)',
                            color: '#86efac',
                            padding: '0.65rem',
                            borderRadius: 8,
                            marginBottom: '1rem'
                        }}
                    >
                        {msg}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Senha atual *</label>
                        <input
                            type="password"
                            required
                            value={senhaAtual}
                            onChange={(e) => setSenhaAtual(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label>Nova senha *</label>
                        <input
                            type="password"
                            required
                            minLength={6}
                            value={novaSenha}
                            onChange={(e) => setNovaSenha(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label>Confirmar nova senha *</label>
                        <input
                            type="password"
                            required
                            minLength={6}
                            value={confirmar}
                            onChange={(e) => setConfirmar(e.target.value)}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <button className="btn btn-primary" disabled={loading}>
                            {loading ? 'Salvando...' : 'Alterar senha'}
                        </button>
                        <Link to="/" className="btn btn-ghost">
                            Voltar
                        </Link>
                    </div>
                </form>
            </div>
        </>
    )
}