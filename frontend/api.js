/** Cliente HTTP do AlunosTech Hub (frontend React).
    - Prefixo API_BASE: vazio em dev (proxy do Vite) ou URL absoluta em produção.
    - Token JWT no localStorage; em 401 limpa sessão e manda para /login. */

const API_BASE = import.meta.env.VITE_API_URL || ''

/** Lê o JWT salvo após o login. */
function getToken() {
  return localStorage.getItem('token')
}

/** Headers JSON + Authorization Bearer quando houver token. */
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

  // Sessão expirada ou token inválido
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

/** Métodos de domínio consumidos pelas pages React. */
export const api = {
  // Auth
  login: (email, senha) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha })
    }),

  /** Usuário logado altera a própria senha. */
  alterarSenha: (senhaAtual, novaSenha) =>
    request('/api/auth/alterar-senha', {
      method: 'POST',
      body: JSON.stringify({ senhaAtual, novaSenha })
    }),

  // Dashboard
  getDashboard: () => request('/api/dashboard'),

  // Clientes (Admin)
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

  // Projetos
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
  /** Gestores e colaboradores da mesma empresa (para selects) */
  getEquipe: (clienteId) => {
    const q = clienteId != null && clienteId !== '' ? `?clienteId=${clienteId}` : ''
    return request(`/api/equipe${q}`)
  },

  // Tarefas (Kanban)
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
  /** status: Pendente | EmAndamento | Concluida */
  atualizarStatusTarefa: (id, status) =>
    request(`/api/tarefas/${id}/status?status=${encodeURIComponent(status)}`, {
      method: 'PATCH'
    }),

  // Usuários (somente Admin na API)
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

/** Persiste token + dados do usuário após login bem-sucedido. */
export function saveSession(loginResponse) {
  localStorage.setItem('token', loginResponse.token)
  localStorage.setItem(
    'user',
    JSON.stringify({
      id: loginResponse.id ?? null,
      nome: loginResponse.nome,
      role: loginResponse.role,
      expiraEm: loginResponse.expiraEm,
      fotoPerfil: loginResponse.fotoPerfil || null,
      clienteId: loginResponse.clienteId ?? null,
      clienteNome: loginResponse.clienteNome || 'AlunosTech'
    })
  )
}

/** Remove sessão (logout). */
export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

/** Usuário atual (nome, role, foto) ou null. */
export function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
}

/** Há token salvo? */
export function isAuthenticated() {
  return !!getToken()
}
