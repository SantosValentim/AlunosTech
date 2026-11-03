import { Routes, Route, Navigate } from 'react-router-dom'
import { isAuthenticated } from './services/api'
import Login from './pages/Login'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Clientes from './pages/Clientes'
import Projetos from './pages/Projetos'
import ProjetoDetalhe from './pages/ProjetoDetalhe'
import Usuarios from './pages/Usuarios'       
import AlterarSenha from './pages/AlterarSenha'

/** Sem JWT no localStorage -> redireciona para login */
function PrivateRoute({ children }) {
    return isAuthenticated() ? children : <Navigate to="/login" replace />
}

export default function App() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />

            <Route
                path="/"
                element={
                    <PrivateRoute>
                        <Layout />
                    </PrivateRoute>
                }
            >
                <Route index element={<Dashboard />} />
                <Route path="clientes" element={<Clientes />} />
                <Route path="projetos" element={<Projetos />} />
                <Route path="projetos/:id" element={<ProjetoDetalhe />} />
                <Route path="usuarios" element={<Usuarios />} />
                <Route path="alterar-senha" element={<AlterarSenha />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    )
}