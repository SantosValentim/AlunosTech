import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearSession, getUser } from '../services/api'
import { useState } from 'react'

/**
 * Layout autenticado.
 * - Admin: Dashboard, Clientes, Projetos, Usuários
 * - Gestor: Dashboard, Projetos (sem Clientes/Usuários)
 * - Colaborador: apenas Projetos (sem Clientes/Usuários)
 * Dropdown: Alterar senha + Sair
 */
export default function Layout() {
  const navigate = useNavigate()
  const user = getUser()
  const [menuOpen, setMenuOpen] = useState(false)
  const isAdmin = user?.role === 'Admin'
  const isColaborador = user?.role === 'Colaborador'

  function handleLogout() {
    clearSession()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="logo">
          Alunos<span>Tech</span> Hub
        </div>

        {/* Colaborador não usa dashboard como página principal, mas pode ter o link omitido */}
        {!isColaborador && (
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Dashboard
          </NavLink>
        )}

        {/* Somente Admin gerencia clientes */}
        {isAdmin && (
          <NavLink to="/clientes" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Clientes
          </NavLink>
        )}

        <NavLink to="/projetos" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          Projetos
        </NavLink>

        {/* Somente Admin gerencia contas */}
        {isAdmin && (
          <NavLink to="/usuarios" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Usuários
          </NavLink>
        )}
      </aside>

      <div className="main">
        <div className="topbar">
          <div />
          <div className="user-menu-wrap">
            <button className="user-chip" type="button" onClick={() => setMenuOpen((v) => !v)}>
              {user?.fotoPerfil ? (
                <img src={user.fotoPerfil} alt="" className="avatar-sm" />
              ) : (
                <span className="avatar-sm avatar-placeholder">
                  {(user?.nome || 'U').slice(0, 2).toUpperCase()}
                </span>
              )}
              <span>{user?.nome}</span>
              <span style={{ opacity: 0.6 }}>▾</span>
            </button>
            {menuOpen && (
              <div className="user-dropdown">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    navigate('/alterar-senha')
                  }}
                >
                  Alterar senha
                </button>
                <button type="button" className="danger" onClick={handleLogout}>
                  Sair
                </button>
              </div>
            )}
          </div>
        </div>
        <Outlet />
      </div>
    </div>
  )
}
