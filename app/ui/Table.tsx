'use client';
import { Lead } from '@/lib/types';

export default function Table({ rows }: { rows: Lead[] }) {
  return (
    <div className="card" style={{marginTop:12}}>
      <div style={{overflowX:'auto'}}>
        <table style={{minWidth:1200,width:'100%',borderCollapse:'separate',borderSpacing:0}}>
          <thead>
            <tr>
              <th>Fecha</th><th>Nombre</th><th>Provincia</th><th>Vendedor</th>
              <th>Interés</th><th>Lugar</th><th>Contactado</th><th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r,i)=>(
              <tr key={i}>
                <td>{new Date(r.fecha).toLocaleDateString()}</td>
                <td>{r.nombre||''}</td>
                <td>{r.provincia||''}</td>
                <td>{r.vendedor||''}</td>
                <td>{r.interes||''}</td>
                <td>{r.lugar||''}</td>
                <td>{r.contactado||''}</td>
                <td>{r.estado||''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
