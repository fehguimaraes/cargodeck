import React from 'react';
import { formatWeight, convertWeight } from './AircraftData';
import { utcStamp, formatEtd, formatDuration, documentDate } from './FlightFormat';
import { partLabel } from './ShipmentInfo';

export default function ManifestDocument({ flightData, cargoData, manifestNumber, displayUnit = 'KG' }) {
  if (!flightData || !cargoData) return null;

  const currentDate = utcStamp(new Date());

  return (
    <div className="bg-white text-black p-8 font-mono text-sm min-h-[800px]" id="manifest-document">
      {/* Header */}
      <div className="border-2 border-black p-4 mb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold">CARGO MANIFEST</h1>
            <p className="text-xs mt-1">FREIGHT DISPATCH - SIMULATION DOCUMENT</p>
          </div>
          <div className="text-right">
            <p className="font-bold">{manifestNumber}</p>
            {cargoData.seed && <p className="text-xs">SEED {cargoData.seed}</p>}
            <p className="text-xs">{currentDate} UTC</p>
          </div>
        </div>
      </div>

      {/* Flight Info */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="border border-black p-3">
          <table className="w-full text-xs">
            <tbody>
              <tr>
                <td className="font-bold pr-4">FLIGHT:</td>
                <td>{flightData.flight_number}</td>
              </tr>
              <tr>
                <td className="font-bold pr-4">DATE:</td>
                <td>{documentDate(flightData)}</td>
              </tr>
              <tr>
                <td className="font-bold pr-4">AIRCRAFT:</td>
                <td>{flightData.aircraft_type} / {flightData.aircraft_name}</td>
              </tr>
              <tr>
                <td className="font-bold pr-4">REGISTRATION:</td>
                <td>{flightData.registration || 'N/A - SIMULATION'}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="border border-black p-3">
          <table className="w-full text-xs">
            <tbody>
              <tr>
                <td className="font-bold pr-4">ORIGIN:</td>
                <td>{flightData.origin} - {flightData.origin_name}</td>
              </tr>
              <tr>
                <td className="font-bold pr-4">DESTINATION:</td>
                <td>{flightData.destination} - {flightData.destination_name}</td>
              </tr>
              <tr>
                <td className="font-bold pr-4">ETD:</td>
                <td>{formatEtd(flightData.departure_time) || 'N/A'}</td>
              </tr>
              <tr>
                <td className="font-bold pr-4">FLIGHT TIME:</td>
                <td>{formatDuration(flightData.flight_time) || 'N/A'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Load Summary */}
      <div className="border border-black p-3 mb-4">
        <h2 className="font-bold mb-2 border-b border-black pb-1">LOAD SUMMARY</h2>
        <div className="grid grid-cols-4 gap-4 text-xs">
          <div>
            <p className="text-gray-600">TOTAL CARGO</p>
            <p className="font-bold text-lg">
              {formatWeight(
                displayUnit === 'KG' ? cargoData.totalWeight : convertWeight(cargoData.totalWeight, 'KG', displayUnit),
                displayUnit
              )}
            </p>
          </div>
          <div>
            <p className="text-gray-600">ULD COUNT</p>
            <p className="font-bold text-lg">{cargoData.ulds.length}</p>
          </div>
          <div>
            <p className="text-gray-600">UTILIZATION</p>
            <p className="font-bold text-lg">{cargoData.payloadUtilization}%</p>
          </div>
          <div>
            <p className="text-gray-600">EST. CG</p>
            <p className="font-bold text-lg">{cargoData.cgPosition}% MAC</p>
          </div>
        </div>
      </div>

      {/* Section Weights */}
      <div className="border border-black p-3 mb-4">
        <h2 className="font-bold mb-2 border-b border-black pb-1">STRUCTURAL LOAD BY SECTION</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-black">
              <th className="text-left py-1">SECTION</th>
              <th className="text-right py-1">WEIGHT</th>
              <th className="text-right py-1">LIMIT</th>
              <th className="text-right py-1">UTIL %</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(cargoData.sectionWeights).map(([key, section]) => {
              const sectionData = section as { name: string; weight: number; maxWeight: number; utilization: number };
              return (
                <tr key={key} className="border-b border-gray-300">
                  <td className="py-1">{sectionData.name}</td>
                  <td className="text-right py-1">
                    {formatWeight(
                      displayUnit === 'KG' ? sectionData.weight : convertWeight(sectionData.weight, 'KG', displayUnit),
                      displayUnit
                    )}
                  </td>
                  <td className="text-right py-1">
                    {formatWeight(
                      displayUnit === 'KG' ? sectionData.maxWeight : convertWeight(sectionData.maxWeight, 'KG', displayUnit),
                      displayUnit
                    )}
                  </td>
                  <td className="text-right py-1">{sectionData.utilization}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ULD List */}
      <div className="border border-black p-3 mb-4">
        <h2 className="font-bold mb-2 border-b border-black pb-1">ULD MANIFEST</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-black">
              <th className="text-left py-1">ULD ID</th>
              <th className="text-left py-1">TYPE</th>
              <th className="text-left py-1">POS</th>
              <th className="text-right py-1">WEIGHT</th>
              <th className="text-left py-1">AWB</th>
              <th className="text-left py-1">DESCRIPTION</th>
            </tr>
          </thead>
          <tbody>
            {cargoData.ulds.map((uld, index) => (
              <tr key={index} className="border-b border-gray-300">
                <td className="py-1 font-bold">{uld.uld_id}</td>
                <td className="py-1">{uld.uld_type}</td>
                <td className="py-1">{uld.position}</td>
                <td className="text-right py-1">
                  {formatWeight(
                    displayUnit === 'KG' ? uld.weight : convertWeight(uld.weight, 'KG', displayUnit),
                    displayUnit
                  )}
                </td>
                <td className="py-1">{uld.awb_number}{partLabel(uld) ? ` (${partLabel(uld)})` : ''}</td>
                <td className="py-1 truncate max-w-[200px]">{uld.cargo_description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Remarks */}
      <div className="border border-black p-3 mb-4">
        <h2 className="font-bold mb-2 border-b border-black pb-1">DISPATCHER REMARKS</h2>
        <ul className="text-xs space-y-1">
          {cargoData.remarks.map((remark, index) => (
            <li key={index}>• {remark}</li>
          ))}
        </ul>
      </div>

      {/* Footer */}
      <div className="border-t-2 border-black pt-3 mt-4 text-xs">
        <div className="flex justify-between">
          <div>
            <p className="font-bold">SIMULATION DOCUMENT - NOT FOR REAL OPERATIONS</p>
            <p>Cargo and shipment details are simulated. Any real company names are used for realism only, with no affiliation.</p>
          </div>
          <div className="text-right">
            <p>Generated: {currentDate}</p>
            <p>Freight Dispatch v1.0</p>
          </div>
        </div>
      </div>
    </div>
  );
}