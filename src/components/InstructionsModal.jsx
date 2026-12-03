import React, { useState } from 'react';

const InstructionsModal = ({ onClose }) => {
    const [activeSection, setActiveSection] = useState('pasos');

    const sections = {
        pasos: '📋 Paso a Paso y Carga',
        monitoreo: '🗺️ Capas y Monitoreo',
        herramientas: '📐 Geocercas y Distancias',
        reportes: '📊 Reportes y Métricas',
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(0,0,0,0.55)', display: 'flex', justifyContent: 'center',
            alignItems: 'center', zIndex: 10000
        }}>
            <div style={{
                background: '#f8fafc', borderRadius: '14px', width: '92%', maxWidth: '880px',
                boxShadow: '0 20px 50px rgba(0,0,0,0.25)', position: 'relative',
                maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden'
            }}>
                {/* Header */}
                <div style={{ background: '#0f172a', padding: '20px 25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2 style={{ margin: 0, color: 'white', fontSize: '1.2rem' }}>📖 Manual de Uso — SGCN v2.1</h2>
                    <button onClick={onClose} style={{
                        background: 'none',
                        border: 'none',
                        color: 'white',
                        fontSize: '2rem',
                        cursor: 'pointer',
                        lineHeight: 1,
                        opacity: 0.7,
                        transition: 'opacity 0.2s',
                        padding: '5px'
                    }} onMouseOver={(e) => e.target.style.opacity = 1} onMouseOut={(e) => e.target.style.opacity = 0.7}>×</button>
                </div>

                {/* Tab Navigation */}
                <div style={{ display: 'flex', background: '#1e293b', borderBottom: '2px solid #334155', flexWrap: 'wrap' }}>
                    {Object.entries(sections).map(([key, label]) => (
                        <button
                            key={key}
                            onClick={() => setActiveSection(key)}
                            style={{
                                padding: '10px 20px', background: 'none', border: 'none',
                                color: activeSection === key ? '#38bdf8' : '#94a3b8',
                                borderBottom: activeSection === key ? '2px solid #38bdf8' : '2px solid transparent',
                                cursor: 'pointer', fontSize: '0.85rem', fontWeight: activeSection === key ? '700' : '400',
                                marginBottom: '-2px', transition: 'color 0.2s'
                            }}
                        >{label}</button>
                    ))}
                </div>

                {/* Body */}
                <div style={{ overflowY: 'auto', flex: 1, padding: '25px' }}>

                    {/* --- 1. PASO A PASO Y CARGA DE DATOS --- */}
                    {activeSection === 'pasos' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                            <div style={{ background: 'white', padding: '18px', borderRadius: '10px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
                                <h3 style={{ color: '#0f172a', marginTop: 0, fontSize: '1rem' }}>📋 Instrucciones de Uso</h3>
                                <ol style={{ paddingLeft: '20px', color: '#475569', fontSize: '0.84rem', lineHeight: 1.75, marginBottom: 0 }}>
                                    <li>Abra la pestaña <strong>💾 Datos y Carga</strong> para subir los archivos Excel de <strong>👥 Personal</strong> y <strong>⚙️ Procesos</strong>.</li>
                                    <li>Si necesita el formato base, descárguelo con el botón <strong>📋 Plantilla</strong> correspondiente.</li>
                                    <li>En <strong>🗺️ Capas</strong>, active las capas que desee visualizar en el mapa (Personal, Clima, Tráfico, Red de Apoyo o Sismos).</li>
                                    <li>Dibuje la zona del evento sobre el mapa usando polígono, círculo, rectángulo o conectando pines.</li>
                                    <li>Complete el panel <strong>📝 Registro de Evento</strong> (tipo, nivel de alerta, radio de sedes cercanas y descripción).</li>
                                    <li>Revise la tabla de sedes y procesos impactados, guarde el evento y descargue el <strong>PDF</strong> o el <strong>Excel Zona de Afectación</strong>.</li>
                                </ol>
                            </div>
                            <div style={{ background: 'white', padding: '18px', borderRadius: '10px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}>
                                <h3 style={{ color: '#2563eb', marginTop: 0, fontSize: '1rem' }}>💾 Botones de Datos y Carga</h3>
                                <ul style={{ paddingLeft: '18px', color: '#475569', fontSize: '0.83rem', lineHeight: 1.75, marginBottom: 0 }}>
                                    <li><strong>📤 Cargar (Personal / Procesos):</strong> Importa el archivo Excel de colaboradores o procesos en la sesión actual.</li>
                                    <li><strong>📋 Plantilla (Personal / Procesos):</strong> Descarga el archivo Excel con las columnas requeridas.</li>
                                    <li><strong>🗑️ Limpiar:</strong> Retira de la vista los datos de personal o procesos cargados.</li>
                                    <li><strong>💾 Guardar Evento:</strong> Registra el evento en el historial de la sesión.</li>
                                    <li><strong>📥 Generar PDF / 📊 Descargar Excel Zona de Afectación:</strong> Descarga el informe en PDF o el archivo multipestaña en Excel.</li>
                                    <li><strong>📜 Ver Historial / 🗑️ Borrar Historial:</strong> Consulta o elimina los eventos guardados.</li>
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* --- 2. CAPAS Y MONITOREO --- */}
                    {activeSection === 'monitoreo' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            {[
                                { icon: '📋', color: '#0f172a', title: 'Directorio de Sedes', desc: 'Muestra el listado de las 30 sedes, sus procesos cargados con RTO y MTPD, y la pestaña de ubicaciones externas de referencia.' },
                                { icon: '👥', color: '#7c3aed', title: 'Personal y 🔥 Mapa de Calor', desc: 'Activa en el mapa los puntos de colaboradores cargados desde Excel y la capa térmica de concentración geográfica.' },
                                { icon: '🚑', color: '#059669', title: 'Red de Apoyo', desc: 'Visualiza hospitales, clínicas, estaciones de bomberos y Policía/CAI al acercar el mapa en las 13 ciudades.' },
                                { icon: '🌋', color: '#dc2626', title: 'Capa de Sismos', desc: 'Muestra los sismos recientes en Colombia, la sede más cercana, el botón 🔄 Actualizar Sismos y el acceso directo al Boletín SGC (Sismos).' },
                                { icon: '☁️', color: '#0ea5e9', title: 'Clima y Radar de Lluvias', desc: 'Consulta la temperatura, velocidad del viento, condición actual en cada sede y el radar de precipitaciones.' },
                                { icon: '🚗', color: '#f97316', title: 'Tráfico en Vivo (Waze)', desc: 'Abre el visor integrado de Waze para consultar congestiones, cierres viales y movilidad.' },
                                { icon: '🔍', color: '#334155', title: 'Búsqueda Universal y de Calles', desc: 'Use la lupa lateral para ubicar sedes, ciudades o colaboradores, y el buscador superior derecho del mapa para localizar direcciones.' },
                                { icon: '📰', color: '#2563eb', title: 'Noticias y Ayuda', desc: 'Consulta titulares en 6 categorías (Emergencias, Factores Sociales, Físicos/Ambientales, Servicios Públicos, IT y Movilidad) y abre este manual.' },
                            ].map(item => (
                                <div key={item.title} style={{ background: 'white', borderRadius: '10px', padding: '15px', display: 'flex', gap: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: `4px solid ${item.color}` }}>
                                    <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{item.icon}</span>
                                    <div>
                                        <strong style={{ color: '#0f172a', fontSize: '0.92rem' }}>{item.title}</strong>
                                        <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.82rem', lineHeight: 1.5 }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* --- 3. GEOCERCAS Y DISTANCIAS --- */}
                    {activeSection === 'herramientas' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            {[
                                { icon: '📍', color: '#7c3aed', title: 'Geocerca con Pines', desc: 'Active el marcador en la barra derecha del mapa, coloque 3 o más pines alrededor del área y pulse "🔗 Conectar Pines y Crear Zona" para cerrar el polígono.' },
                                { icon: '⬠', color: '#dc2626', title: 'Polígonos, Círculos y Rectángulos', desc: 'Dibuje una o varias zonas simultáneas sobre el mapa usando las herramientas de dibujo del costado derecho.' },
                                { icon: '📏', color: '#0284c7', title: 'Tarjeta de Distancias y Regla (╱)', desc: 'Al trazar una zona aparece abajo a la izquierda "📏 Distancia a Sedes" (toque cualquier sede para trazar su línea). También puede usar la herramienta de línea (╱) para medir rutas.' },
                                { icon: '📐', color: '#f59e0b', title: 'Radio de Sedes Cercanas', desc: 'En "📝 Registro de Evento" seleccione el radio de cercanía entre 500 m, 1 km, 2 km, 5 km o 10 km.' },
                                { icon: '✏️', color: '#10b981', title: 'Editar y Borrar Zonas', desc: 'Use ✏️ para mover vértices y pulse "✅ Terminar Edición y Guardar". Para limpiar el mapa rápidamente, pulse "🗑️ Borrar Zona(s) del Mapa".' },
                                { icon: '⚙️', color: '#c2410c', title: 'Detalle de Sedes y Procesos', desc: 'Al marcar una zona sobre sedes se muestra automáticamente la tabla de sedes impactadas y sus procesos, con filtros por nivel de criticidad, compañía y texto.' },
                            ].map(item => (
                                <div key={item.title} style={{ background: 'white', borderRadius: '10px', padding: '16px', display: 'flex', gap: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: `4px solid ${item.color}` }}>
                                    <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{item.icon}</span>
                                    <div>
                                        <strong style={{ color: '#0f172a', fontSize: '0.92rem' }}>{item.title}</strong>
                                        <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.82rem', lineHeight: 1.5 }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* --- 4. REPORTES Y MÉTRICAS --- */}
                    {activeSection === 'reportes' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            {[
                                { icon: '📥', color: '#10b981', title: 'Generar Informe PDF', desc: 'Descarga el reporte ejecutivo con imagen del mapa, resumen de impacto, gráficas, sedes con distancia al evento, procesos afectados, colaboradores, red de apoyo y directorio de emergencias.' },
                                { icon: '📊', color: '#166534', title: 'Descargar Excel Zona de Afectación', desc: 'Descarga un archivo multipestaña en Excel con: Resumen del Evento, Procesos Afectados, Sedes Impactadas, Colaboradores, Ubicaciones Externas y Red de Apoyo.' },
                                { icon: '📈', color: '#2563eb', title: 'Panel de Métricas', desc: 'Desde la pestaña "📊 Métricas" active las gráficas de Continuidad Operativa, Impacto por Ciudad, Estado Sedes Bogotá, Procesos por Nivel de Criticidad y Compañía, Personal y Eventos.' },
                                { icon: '🎨', color: '#c2410c', title: 'Niveles de Criticidad de Procesos', desc: 'Los procesos se clasifican y filtran en 4 niveles: 🔴 Crítico, 🟠 Esencial, 🟡 Importante y 🟢 De Apoyo, mostrando además el RTO Crítico por sede.' },
                            ].map(item => (
                                <div key={item.title} style={{ background: 'white', borderRadius: '10px', padding: '16px', display: 'flex', gap: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', borderLeft: `4px solid ${item.color}` }}>
                                    <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{item.icon}</span>
                                    <div>
                                        <strong style={{ color: '#0f172a', fontSize: '0.92rem' }}>{item.title}</strong>
                                        <p style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.82rem', lineHeight: 1.5 }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{ padding: '14px 25px', borderTop: '1px solid #e2e8f0', textAlign: 'right', background: 'white' }}>
                    <button
                        onClick={onClose}
                        style={{
                            background: '#0f172a', color: 'white', border: 'none',
                            padding: '10px 28px', borderRadius: '8px', cursor: 'pointer',
                            fontWeight: '600', fontSize: '0.9rem'
                        }}
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};

export default InstructionsModal;
