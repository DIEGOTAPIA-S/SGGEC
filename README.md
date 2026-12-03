# SGCN — Sistema de Gestión de Continuidad del Negocio (v2.1)
**Aplicación Web Portable / Autónoma (*Zero-Backend*)**

Este repositorio contiene el código fuente y la versión compilada de la herramienta **SGCN v2.1** (Sistema de Georreferenciación para la Gestión de Crisis).

## Arquitectura y Stack
Single Page Application (SPA) 100% del lado del cliente:
- **React 19** + **Vite 7** (`vite-plugin-singlefile`) + **Tailwind CSS 4**
- **Leaflet** + **Turf.js** (análisis geoespacial, geocercas, distancias y clusters)
- **SheetJS (`xlsx@0.20.3`)** + **jsPDF** + **Recharts** (Excel local, PDF ejecutivo y métricas)

## Seguridad y Auditoría
- **Zero-Backend:** Sin servidor propio, sin base de datos remota, sin puertos abiertos ni credenciales embebidas.
- **Cero datos confidenciales en repositorio:** Ni los colaboradores ni la matriz de procesos (RTO/MTPD) vienen precargados; se cargan bajo demanda en memoria volátil (`sessionStorage`, con cierre automático a los 30 minutos).
- **Controles activos:** Política **CSP** en `index.html`, protección **anti-XSS** (DOM `textContent` + validación `http/https`), protección **anti-Formula Injection** en CSV/Excel, límite de carga `15 MB`, geocodificación 100% offline y **Red de Apoyo** 100% local (`511` entidades en `13` ciudades).
- **Verificación:** `npm audit` con **0 vulnerabilidades** y `npm run lint` con **0 errores**.

---

## 💻 Uso Directo (Usuarios Finales — Sin Instalación)
1. Abra la carpeta `dist/`.
2. Haga doble clic en `SGCN-App.html` (o `index.html`) en Chrome o Edge.

---

## 🛠️ Auditoría de Código y Despliegue en Azure / Web Estática
Para compilar desde cero o integrar en un pipeline (Azure Static Web Apps, Azure App Service o Blob Storage Static Website):

```bash
npm ci
npm run lint
npm run build
```

Los artefactos finales listos para publicar se generan en la carpeta `dist/` (`dist/index.html` y `dist/SGCN-App.html`). Consulte la documentación completa y ficha técnica en `Manual_y_Documentacion_SGCN.md`.
