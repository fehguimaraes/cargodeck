import React from 'react';
import { formatWeight, convertWeight } from './AircraftData';
import { format } from 'date-fns';

export default function NOTOCDocument({ flightData, cargoData, manifestNumber, displayUnit = 'KG' }) {
  if (!flightData || !cargoData || !cargoData.notocRequired) return null;

  const currentDate = format(new Date(), 'dd MMM yyyy HH:mm');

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
          <p className="font-bold text-lg">{format(new Date(), 'dd MMM yyyy')}</p>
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
      <div className="border border-black mb-4">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-gray-200 border-b border-black">
              <th className="p-2 text-left border-r border-black">ULD/POS</th>
              <th className="p-2 text-left border-r border-black">PROPER SHIPPING NAME</th>
              <th className="p-2 text-left border-r border-black">UN NO.</th>
              <th className="p-2 text-left border-r border-black">CLASS</th>
              <th className="p-2 text-left border-r border-black">PG</th>
              <th className="p-2 text-left border-r border-black">QTY</th>
              <th className="p-2 text-left">NET WT</th>
            </tr>
          </thead>
          <tbody>
            {cargoData.notocItems.map((item, index) => (
              <tr key={index} className="border-b border-gray-300">
                <td className="p-2 border-r border-gray-300 font-bold">
                  {item.uld_id}<br/>
                  <span className="font-normal text-gray-600">{item.position}</span>
                </td>
                <td className="p-2 border-r border-gray-300">{item.proper_shipping_name}</td>
                <td className="p-2 border-r border-gray-300 font-bold">{item.un_number}</td>
                <td className="p-2 border-r border-gray-300">{item.class}</td>
                <td className="p-2 border-r border-gray-300">{item.packing_group}</td>
                <td className="p-2 border-r border-gray-300">{item.quantity}</td>
                <td className="p-2">{item.net_weight}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Handling Instructions */}
      <div className="border border-black p-3 mb-4">
        <h2 className="font-bold mb-2 border-b border-black pb-1">HANDLING INSTRUCTIONS</h2>
        <ul className="text-xs space-y-1">
          <li>• All dangerous goods properly packaged, marked, and labeled per IATA DGR</li>
          <li>• Segregation requirements verified</li>
          <li>• Emergency response information available in cockpit</li>
          <li>• Cargo area fire suppression system operational</li>
        </ul>
      </div>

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