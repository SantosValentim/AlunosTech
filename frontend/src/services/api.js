/** Cliente HTTP do AlunosTech Hub (frontend React).
 * - Prefixo API_BASE: vazio em dev (proxy do Vite) ou URL absoluta em produção.
 * - Token JWT no localStorage; em 401 limpa sessão e manda para /login. */

const API_BASE = import.meta.env.VITE_API_URL || ''

function getToken() {
    return localStorage.getItem('token')
}

function getAuthHeaders() {
    const token = getToken()
    return {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
}

/** fetch tipado para a API. 204 -> null, erro -> Error com mensagem do backend (campo "erro"). */
async function request(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
            ...getAuthHeaders(),
            ...options.headers
        }
    })

    if (res.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.href = '/login'
        throw new Error('Não autorizado')
    }

    if (res.status === 204) return null

    const data = await res.json().catch(() => null)

    if (!res.ok) {
        throw new Error(data?.erro || data?.title || `Erro ${res.status}`)
    }

    return data
}

export const api = {
    login: (email, senha) =>
        request('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, senha })
        }),

    alterarSenha: (senhaAtual, novaSenha) =>
        request('/api/auth/alterar-senha', {
            method: 'POST',
            body: JSON.stringify({ senhaAtual, novaSenha })
        }),

    getDashboard: () => request('/api/dashboard'),

    getClientes: (ativo) => {
        const q = ativo === undefined || ativo === null ? '' : `?ativo=${ativo}`
        return request(`/api/clientes${q}`)
    },
    getCliente: (id) => request(`/api/clientes/${id}`),
    createCliente: (data) =>
        request('/api/clientes', {
            method: 'POST',
            body: JSON.stringify(data)
        }),

    getProjetos: () => request('/api/projetos'),
    getProjeto: (id) => request(`/api/projetos/${id}`),
    createProjeto: (data) =>
        request('/api/projetos', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
    updateProjeto: (id, data) =>
        request(`/api/projetos/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
    updateProjetoStatus: (id, status) =>
        request(`/api/projetos/${id}/status?status=${encodeURIComponent(status)}`, {
            method: 'PATCH'
        }),

    getEquipe: (clienteId) => {
        const q = clienteId != null && clienteId !== '' ? `?clienteId=${clienteId}` : ''
        return request(`/api/equipe${q}`)
    },

    getTarefas: (projetoId) => request(`/api/projetos/${projetoId}/tarefas`),
    createTarefa: (data) =>
        request('/api/tarefas', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
    concluirTarefa: (id) =>
        request(`/api/tarefas/${id}/concluir`, {
            method: 'PATCH'
        }),

    /** Altera status da tarefa.
     * @param {string} status - Pendente | EmAndamento | Concluida
     * @param {string} [expectedStatus] - status que a UI viu (conflito se mudou no servidor) */
    atualizarStatusTarefa: (id, status, expectedStatus) => {
        const q = new URLSearchParams({ status })
        if (expectedStatus) q.set('expectedStatus', expectedStatus)
        return request(`/api/tarefas/${id}/status?${q}`, { method: 'PATCH' })
    },

    deleteTarefa: (id) =>
        request(`/api/tarefas/${id}`, {
            method: 'DELETE'
        }),

    getUsuarios: () => request('/api/usuarios'),
    createUsuario: (data) =>
        request('/api/usuarios', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
    updateUsuario: (id, data) =>
        request(`/api/usuarios/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        }),
    deleteUsuario: (id) =>
        request(`/api/usuarios/${id}`, {
            method: 'DELETE'
        })
}

export function saveSession(loginResponse) {
    localStorage.setItem('token', loginResponse.token)
    localStorage.setItem(
        'user',
        JSON.stringify({
            id: loginResponse.id ?? null,
            nome: loginResponse.nome,
            role: loginResponse.role,
            fotoPerfil: loginResponse.fotoPerfil ?? null,
            clienteId: loginResponse.clienteId ?? null,
            clienteNome: loginResponse.clienteNome ?? null,
            expiraEm: loginResponse.expiraEm
        })
    )
}

export function clearSession() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
}

export function getUser() {
    try {
        return JSON.parse(localStorage.getItem('user') || 'null')
    } catch {
        return null
    }
}

export function isAuthenticated() {
    return !!getToken()
}