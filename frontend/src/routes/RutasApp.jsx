import { Navigate, Route, Routes } from 'react-router'
import { Inicio } from '../pages/Inicio'
import { Login } from '../pages/Login'
import { ProtectedRoute } from './ProtectedRoute'
import { PublicRoute } from './PublicRoute'
import { Gimnasio } from '../pages/Gimnasio'
import { Invitacion } from '../pages/Invitacion'
import { Perfil } from '../pages/Perfil'
import { Recuperar } from '../pages/Recuperar'
import { Registro } from '../pages/Registro'
import { Verificar } from '../pages/Verificar'
import { NuevaContrasena } from '../pages/NuevaContrasena'
import { MarcoApp } from '../components/MarcoApp'
import { Gestion } from '../pages/Gestion'
import { Temario } from '../pages/Temario'
import { Horario } from '../pages/Horario'
import { Clase } from '../pages/Clase'
import { Fichar } from '../pages/Fichar'
import { Escanear } from '../pages/Escanear'
import { Examenes } from '../pages/Examenes'
import { Convocatoria } from '../pages/Convocatoria'
import { Torneos } from '../pages/Torneos'
import { Torneo } from '../pages/Torneo'
import { Combates } from '../pages/Combates'
import { Alumnos } from '../pages/Alumnos'
import { Avisos } from '../pages/Avisos'
import { FichaAlumno } from '../pages/FichaAlumno'

export const RutasApp = () => {
  return (
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/recuperar" element={<Recuperar />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<MarcoApp />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/gimnasios/:gimnasioId/gestion" element={<Gestion />} />
          <Route path="/gimnasios/:gimnasioId/temario" element={<Temario />} />
          <Route path="/gimnasios/:gimnasioId" element={<Gimnasio />} />
          <Route path="/gimnasios/:gimnasioId/horario" element={<Horario />} />
          <Route path="/gimnasios/:gimnasioId/clases/:claseId" element={<Clase />} />
          <Route path="/gimnasios/:gimnasioId/fichar/:claseId/:codigo" element={<Fichar />} />
          <Route path="/gimnasios/:gimnasioId/clases/:claseId/escanear" element={<Escanear />} />
          <Route path="/gimnasios/:gimnasioId/examenes" element={<Examenes />} />
          <Route
            path="/gimnasios/:gimnasioId/convocatorias/:convocatoriaId"
            element={<Convocatoria />}
          />
          <Route path="/gimnasios/:gimnasioId/torneos" element={<Torneos />} />
          <Route path="/gimnasios/:gimnasioId/combates" element={<Combates />} />
          <Route path="/gimnasios/:gimnasioId/torneos/:torneoId" element={<Torneo />} />
          <Route path="/gimnasios/:gimnasioId/alumnos" element={<Alumnos />} />
          <Route path="/gimnasios/:gimnasioId/avisos" element={<Avisos />} />
          <Route path="/gimnasios/:gimnasioId/alumnos/:usuarioId" element={<FichaAlumno />} />
          <Route path="/gimnasios/:gimnasioId/progreso" element={<FichaAlumno />} />
          <Route path="/perfil" element={<Perfil />} />
        </Route>
      </Route>

      <Route path="/invitacion/:codigo" element={<Invitacion />} />
      <Route path="/verificar/:usuarioId/:token" element={<Verificar />} />
      <Route path="/nueva-pass/:usuarioId/:token" element={<NuevaContrasena />} />
      <Route path="/*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
