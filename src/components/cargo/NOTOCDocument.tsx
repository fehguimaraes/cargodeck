import React from 'react';
import { formatWeight, convertWeight } from './AircraftData';
import { utcStamp, documentDate } from './FlightFormat';
import { buildNotocItems, SEGREGATION_NOTE } from './DangerousGoods';
import { buildSegregationReport } from './SegregationReport';
import { getAircraftConfig } from './AircraftData';

export default function NOTOCDocument({ flightData, cargoData, manifestNumber, displayUnit = 'KG' }) {
  if (!flightData || !cargoData || !cargoData.notocRequired) return null;

  const currentDate = `${utcStamp(new Date())}Z`;

  // Read from the ULDs as they are now, so a ULD that was moved shows its new position.
  // Manifests saved before dangerous goods had real data only have the old flat list.
  const live = buildNotocItems(cargoData.ulds || []);
  const items = live.length > 0 ? live : (cargoData.notocItems || []);
  const legacy = live.length === 0 && items.length > 0;
  const animals = (cargoData.ulds || []).filter(u => u.category === 'live_animals');
  const segregation = buildSegregationReport(cargoData.ulds || [], getAircraftConfig(flightData.aircraft_type));
  const notes = [...new Set(live.filter(i => i.note).map(i => `${i.un_number}: ${i.note}`))];

  return (
    <div className="bg-white text-black p-8 font-mono text-sm min-h-[600px]" id="notoc-document">
      {/* Header - Yellow stripe simulation */}
      <div className="bg-amber-400 p-4 mb-4 border-2 border-black">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold">NOTOC</h1>
            <p className="text-sm font-bold">NOTIFICATION TO CAPTAIN</p>
            <p className="text-xs">SPECIAL LOAD / DANGEROUS GOODS</p>
          </div>
          <div className="text-right">
            <p className="text-xs">SIMULATION DOCUMENT ONLY</p>
            <p className="text-xs font-bold">{manifestNumber}</p>
            {cargoData.seed && <p className="text-xs">SEED {cargoData.seed}</p>}
          </div>
        </div>
      </div>

      {/* Flight Info */}
      <div className="grid grid-cols-3 gap-4 mb-4 text-xs">
        <div className="border border-black p-2">
          <p className="text-gray-600">FLIGHT</p>
          <p className="font-bold text-lg">{flightData.flight_number}</p>
        </div>
        <div className="border border-black p-2">
          <p className="text-gray-600">ROUTING</p>
          <p className="font-bold text-lg">{flightData.origin} → {flightData.destination}</p>
        </div>
        <div className="border border-black p-2">
          <p className="text-gray-600">DATE</p>
          <p className="font-bold text-lg">{documentDate(flightData)}</p>
        </div>
      </div>

      {/* Warning Box */}
      <div className="border-2 border-red-600 bg-red-50 p-3 mb-4">
        <p className="font-bold text-red-700 text-center">
          ⚠️ SIMULATION ONLY - NOT FOR REAL FLIGHT OPERATIONS ⚠️
        </p>
        <p className="text-xs text-center text-red-600 mt-1">
          This document is generated for flight simulation purposes and does not represent actual dangerous goods.
        </p>
      </div>

      {/* DG Items Table */}
      {items.length > 0 && (
        <div className="border border-black mb-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-200 border-b border-black">
                <th className="p-2 text-left border-r border-black">ULD/POS</th>
                {!legacy && <th className="p-2 text-left border-r border-black">AWB</th>}
                <th className="p-2 text-left border-r border-black">PROPER SHIPPING NAME</th>
                <th className="p-2 text-left border-r border-black">CLASS</th>
                <th className="p-2 text-left border-r border-black">UN NO.</th>
                <th className="p-2 text-left border-r border-black">PG</th>
                <th className="p-2 text-left border-r border-black">PKGS × NET/PKG</th>
                {!legacy && <th className="p-2 text-left border-r border-black">PI</th>}
                {!legacy && <th className="p-2 text-left border-r border-black">CAO</th>}
                {!legacy && <th className="p-2 text-left border-r border-black">ERG</th>}
                <th className="p-2 text-left">TOTAL NET</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={index} className="border-b border-gray-300 align-top">
                  <td className="p-2 border-r border-gray-300 font-bold">
                    {item.uld_id}<br/>
                    <span className="font-normal text-gray-600">{item.position}</span>
                  </td>
                  {!legacy && <td className="p-2 border-r border-gray-300 font-mono">{item.awb_number}</td>}
                  <td className="p-2 border-r border-gray-300">{item.proper_shipping_name}</td>
                  <td className="p-2 border-r border-gray-300">{item.class}{item.subsidiary_risk ? ` (${item.subsidiary_risk})` : ''}</td>
                  <td className="p-2 border-r border-gray-300 font-bold">{item.un_number}</td>
                  <td className="p-2 border-r border-gray-300">{item.packing_group || '-'}</td>
                  <td className="p-2 border-r border-gray-300">{item.quantity}</td>
                  {!legacy && <td className="p-2 border-r border-gray-300">{item.packing_instruction}</td>}
                  {!legacy && <td className="p-2 border-r border-gray-300 font-bold">{item.cao ? 'CAO' : '-'}</td>}
                  {!legacy && <td className="p-2 border-r border-gray-300">{item.erg}</td>}
                  <td className="p-2">{item.net_weight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {notes.length > 0 && (
        <div className="border border-black p-3 mb-4 text-xs">
          <h2 className="font-bold mb-1 border-b border-black pb-1">NOTES</h2>
          <ul className="space-y-1">
            {notes.map(note => <li key={note}>• {note}</li>)}
          </ul>
        </div>
      )}

      {/* Segregation, pair by pair */}
      {!legacy && (
        <div className="border border-black p-3 mb-4 text-xs">
          <h2 className="font-bold mb-2 border-b border-black pb-1">SEGREGATION CHECK</h2>
          {segregation.rows.length > 0 ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-black">
                  <th className="text-left p-1">ULD / POS</th>
                  <th className="text-left p-1">ULD / POS</th>
                  <th className="text-left p-1">LABELS</th>
                  <th className="text-left p-1">PLACEMENT</th>
                  <th className="text-left p-1">RESULT</th>
                </tr>
              </thead>
              <tbody>
                {segregation.rows.map((row, i) => (
                  <tr key={i} className="border-b border-gray-300">
                    <td className="p-1">{row.a} / {row.posA}</td>
                    <td className="p-1">{row.b} / {row.posB}</td>
                    <td className="p-1">{row.labels}</td>
                    <td className="p-1">{row.placement}</td>
                    <td className={`p-1 font-bold ${row.ok ? '' : 'text-red-700'}`}>{row.ok ? 'OK' : 'CONFLICT'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>No pair of the lines above has labels that must be segregated.</p>
          )}
          <p className="mt-2 text-gray-700">
            Rule: not in the same ULD, not in adjacent rows. {segregation.unrestricted} other pair(s) have no segregation requirement between their labels.
          </p>
        </div>
      )}

      {/* Handling Instructions */}
      <div className="border border-black p-3 mb-4">
        <h2 className="font-bold mb-2 border-b border-black pb-1">HANDLING INSTRUCTIONS</h2>
        <ul className="text-xs space-y-1">
          <li>• CAO: package bears the Cargo Aircraft Only label; loaded where it can be seen and reached (main deck). Exempt: Class 3 PG III without subsidiary risk, 6.1, 6.2, 7 and 9</li>
          <li>• All dangerous goods properly packaged, marked, and labeled per IATA DGR</li>
          <li>• Segregation checked pair by pair above (simulation: {SEGREGATION_NOTE})</li>
          <li>• Emergency response information available in cockpit (ERG = emergency response drill code)</li>
          <li>• Cargo area fire suppression system operational</li>
        </ul>
      </div>

      {/* Other special loads */}
      {animals.length > 0 && (
        <div className="border border-black p-3 mb-4 bg-green-50">
          <h2 className="font-bold mb-2 border-b border-black pb-1">OTHER SPECIAL LOAD - LIVE ANIMALS (AVI)</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-black">
                <th className="text-left p-1">ULD/POS</th>
                <th className="text-left p-1">AWB</th>
                <th className="text-left p-1">DESCRIPTION</th>
              </tr>
            </thead>
            <tbody>
              {animals.map((u, index) => (
                <tr key={index} className="border-b border-gray-300">
                  <td className="p-1 font-bold">{u.uld_id} <span className="font-normal text-gray-600">{u.position}</span></td>
                  <td className="p-1 font-mono">{u.awb_number}</td>
                  <td className="p-1">{u.cargo_description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Temperature Controlled Items */}
      {cargoData.specialCargo && cargoData.specialCargo.filter(u => u.temp_controlled).length > 0 && (
        <div className="border border-black p-3 mb-4 bg-cyan-50">
          <h2 className="font-bold mb-2 border-b border-black pb-1">TEMPERATURE CONTROLLED CARGO</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-black">
                <th className="text-left p-1">ULD</th>
                <th className="text-left p-1">DESCRIPTION</th>
                <th className="text-left p-1">TEMP REQ</th>
              </tr>
            </thead>
            <tbody>
              {cargoData.specialCargo.filter(u => u.temp_controlled).map((item, index) => (
                <tr key={index} className="border-b border-gray-300">
                  <td className="p-1 font-bold">{item.uld_id}</td>
                  <td className="p-1">{item.cargo_description}</td>
                  <td className="p-1 font-bold text-cyan-700">{item.temp_requirement}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Signatures */}
      <div className="grid grid-cols-2 gap-8 mt-8">
        <div className="border-t border-black pt-2">
          <p className="text-xs text-gray-600">DISPATCHER SIGNATURE</p>
          <p className="font-bold italic mt-4">SIMULATION - N/A</p>
          <p className="text-xs mt-1">{currentDate}</p>
        </div>
        <div className="border-t border-black pt-2">
          <p className="text-xs text-gray-600">CAPTAIN ACKNOWLEDGMENT</p>
          <p className="font-bold italic mt-4">_________________________</p>
          <p className="text-xs mt-1">Date/Time: _______________</p>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t-2 border-black pt-3 mt-8 text-xs text-center">
        <p className="font-bold">FREIGHT DISPATCH - SIMULATION NOTOC</p>
        <p>This document is for flight simulation purposes only. Cargo details are simulated; any real company names are used for realism only.</p>
      </div>
    </div>
  );
}