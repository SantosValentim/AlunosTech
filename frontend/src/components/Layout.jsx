import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { clearSession, getUser } from '../services/api'
import { useState } from 'react'

/** Layout autenticado: sidebar + topbar com dropdown.
 * Regras de menu:
 * - Admin: Dashboard, Clientes, Projetos, Usuários
 * - Gestor: Dashboard, Projetos (sem Clientes / Usuários)
 * - Colaborador: só Projetos (sem Dashboard / Clientes / Usuários)
 * Dropdown (todos): Alterar senha + Sair
 */

export default function Layout() {
    const navigate = useNavigate()
    // Dados salvos no localStorage após o login (nome, role, fotoPerfil)
    const user = getUser()
    const [menuOpen, setMenuOpen] = useState(false)

    const isAdmin = user?.role === 'Admin'
    const isColaborador = user?.role === 'Colaborador'

    /** Remove token/user e volta para a tela de login */
    function handleLogout() {
        clearSession()
        navigate('/login')
    }

    return (
        <div className="app-shell">
            {/* MENU LATERAL */}
            <aside className="sidebar">
                <div className="logo">
                    Alunos<span>Tech</span> Hub
                </div>

                {/* Dashboard: Admin e Gestor (Colaborador vai direto para Projetos) */}
                {!isColaborador && (
                    <NavLink
                        to="/"
                        end
                        className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                    >
                        Dashboard
                    </NavLink>
                )}

                {/* Clientes: somente Admin */}
                {isAdmin && (
                    <NavLink
                        to="/clientes"
                        className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                    >
                        Clientes
                    </NavLink>
                )}

                {/* Projetos: todos os perfis autenticados */}
                <NavLink
                    to="/projetos"
                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                    Projetos
                </NavLink>

                {/* Usuários: somente Admin (CRUD de contas) */}
                {isAdmin && (
                    <NavLink
                        to="/usuarios"
                        className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                    >
                        Usuários
                    </NavLink>
                )}
            </aside>

            {/* ÁREA PRINCIPAL */}
            <div className="main">
                <div className="topbar">
                    <div />

                    {/* Chip do usuário + dropdown */}
                    <div className="user-menu-wrap">
                        <button
                            type="button"
                            className="user-chip"
                            onClick={() => setMenuOpen((v) => !v)}
                        >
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

                {/* Conteúdo da rota filha (Dashboard, Projetos, etc.) */}
                <Outlet />
            </div>
        </div>
    )
}