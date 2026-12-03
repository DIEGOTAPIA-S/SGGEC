import { useState, useEffect, useMemo } from 'react';
import { Marker, Popup, Tooltip, useMapEvents } from 'react-leaflet';
import { policeIcon, fireIcon, hospitalIcon } from '../utils/mapIcons';
import apoyoData from '../data/apoyo.json';

const formatTypeName = (type) => {
    switch (type) {
        case 'police': return 'Estación de Policía';
        case 'fire_station': return 'Estación de Bomberos';
        case 'hospital': return 'Hospital / Clínica';
        default: return 'Infraestructura';
    }
};

const getInfraIcon = (type) => {
    switch (type) {
        case 'police': return policeIcon;
        case 'fire_station': return fireIcon;
        case 'hospital': return hospitalIcon;
        default: return policeIcon;
    }
};

/**
 * InfrastructureLayer — Red de Apoyo Oficial 100% Local (511 entidades en 13 ciudades).
 * Sin llamadas externas a Overpass API: instantáneo, privado y 100% disponible offline.
 */
const InfrastructureLayer = ({ visible, onUpdate }) => {
    const [viewport, setViewport] = useState({ bounds: null, zoom: 6 });

    const map = useMapEvents({
        moveend: () => {
            if (visible) {
                setViewport({ bounds: map.getBounds(), zoom: map.getZoom() });
            }
        },
        zoomend: () => {
            if (visible) {
                setViewport({ bounds: map.getBounds(), zoom: map.getZoom() });
            }
        }
    });

    const activeBounds = visible ? (viewport.bounds || map.getBounds()) : null;
    const activeZoom = visible ? (viewport.bounds ? viewport.zoom : map.getZoom()) : 0;

    // Extraer primitivos numéricos para evitar nuevas referencias de LatLngBounds en cada render (previene React #185)
    const swLat = activeBounds ? activeBounds.getSouthWest().lat : null;
    const swLng = activeBounds ? activeBounds.getSouthWest().lng : null;
    const neLat = activeBounds ? activeBounds.getNorthEast().lat : null;
    const neLng = activeBounds ? activeBounds.getNorthEast().lng : null;

    const points = useMemo(() => {
        if (!visible || swLat === null || activeZoom <= 9) return [];

        return apoyoData
            .filter((el) => {
                const lat = parseFloat(el.latitud);
                const lon = parseFloat(el.longitud);
                return (
                    lat >= swLat &&
                    lat <= neLat &&
                    lon >= swLng &&
                    lon <= neLng &&
                    el.nombre &&
                    el.nombre !== 'Sin nombre'
                );
            })
            .map((el) => ({
                id: `local-${el.id}`,
                lat: parseFloat(el.latitud),
                lon: parseFloat(el.longitud),
                type: el.tipo,
                name: el.nombre,
                address: el.direccion && el.direccion.trim() !== '' ? el.direccion : 'No registrada',
                phone: el.telefono && el.telefono.trim() !== '' && el.telefono !== 'None' ? el.telefono.trim() : '',
                isOfficial: true,
                fuente: el.fuente
            }));
    }, [visible, swLat, swLng, neLat, neLng, activeZoom]);

    useEffect(() => {
        if (onUpdate) {
            onUpdate(points);
        }
    }, [points, onUpdate]);

    if (!visible) return null;

    return (
        <>
            {points.map((p) => (
                <Marker key={p.id} position={[p.lat, p.lon]} icon={getInfraIcon(p.type)}>
                    <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                        <strong>{p.name}</strong>
                    </Tooltip>
                    <Popup>
                        <div style={{ minWidth: '180px' }}>
                            <strong style={{ fontSize: '1.1rem', color: '#1e40af', display: 'block', marginBottom: '8px' }}>
                                {p.name}
                            </strong>
                            <div style={{ fontSize: '0.9rem', color: '#334155', lineHeight: '1.4' }}>
                                <span style={{ fontWeight: 'bold' }}>📍 Tipo:</span> {formatTypeName(p.type)}<br />
                                <span style={{ fontWeight: 'bold' }}>🏠 Dir:</span>{' '}
                                {p.address && p.address !== 'No registrada'
                                    ? p.address
                                    : <em style={{ color: '#94a3b8' }}>No registrada</em>
                                }<br />
                                <span style={{ fontWeight: 'bold' }}>📞 Tel:</span>{' '}
                                {p.phone && p.phone !== ''
                                    ? p.phone
                                    : <em style={{ color: '#94a3b8' }}>No registrado</em>
                                }<br />
                                <div style={{
                                    marginTop: '12px',
                                    padding: '6px',
                                    background: '#dcfce7',
                                    color: '#166534',
                                    borderRadius: '6px',
                                    fontSize: '0.75rem',
                                    textAlign: 'center',
                                    fontWeight: 'bold',
                                    border: '1px solid #bbf7d0'
                                }}>
                                    ✅ DATO OFICIAL LOCAL<br />
                                    <span style={{ fontWeight: 'normal', opacity: 0.8 }}>Fuente: {p.fuente}</span>
                                </div>
                            </div>
                        </div>
                    </Popup>
                </Marker>
            ))}
            {activeZoom <= 9 && (
                <div style={{
                    position: 'absolute',
                    top: '10px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: 'rgba(255,255,255,0.9)',
                    padding: '5px 12px',
                    borderRadius: '20px',
                    zIndex: 1000,
                    fontWeight: 'bold',
                    fontSize: '0.8rem',
                    color: '#c2410c',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }}>
                    Acerca el mapa para ver la red de apoyo 🔍
                </div>
            )}
        </>
    );
};

export default InfrastructureLayer;
